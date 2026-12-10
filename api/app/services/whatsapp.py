"""WhatsApp: customers' messages in, replies out (CP9).

In: Meta calls the webhook. Each message is matched to the business by the number it was sent to,
then to the lead by the customer's number (a new lead if it's the first time), and to their open
WhatsApp conversation (a new one if there's none). It's stored, and the worker runs the agents.

Out: every reply in a WhatsApp chat (the AI's, the team's, an answer from Approvals, a visit notice)
goes through the outbox (channels/outbox.py) to `send_message`. WhatsApp only allows free text within
24 hours of the customer's last message; after that a reply isn't sent, and the inbox says why.
Delivery updates (sent, delivered, read, failed) come back through the webhook.
"""

import logging
from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.language import detect_language
from app.channels import whatsapp as wa
from app.core.config import get_settings
from app.core.tenancy import TenantScope
from app.db.models import AgentRun, Conversation, Lead, Message, Tenant
from app.schemas.leads import normalize_phone
from app.services.conversations import add_message
from app.services.errors import Conflict

log = logging.getLogger(__name__)

WINDOW = timedelta(hours=24)
OUTSIDE_WINDOW = (
    "Not sent: WhatsApp only allows replies within 24 hours of the customer's last message. "
    "It can go out once they write again."
)
NOT_CONNECTED = "Not sent: WhatsApp isn't connected (Settings → WhatsApp)."
_RANK = {"pending": 0, "sent": 1, "delivered": 2, "read": 3}


# ---- In ------------------------------------------------------------------------------------------


async def receive(session: AsyncSession, messages: list[wa.Inbound]) -> list[tuple[str, str]]:
    """Store the customers' messages. Returns (tenant id, message id) for each one the agents should
    answer, including one stored earlier that was never answered (a webhook retried after a failure)."""
    queue: list[tuple[str, str]] = []
    for inbound in messages:
        tenant = await session.scalar(
            select(Tenant).where(
                Tenant.whatsapp_phone_number_id == inbound.phone_number_id, Tenant.is_active.is_(True)
            )
        )
        if tenant is None:
            log.warning("WhatsApp message for number %s, which no business uses", inbound.phone_number_id)
            continue
        scope = TenantScope(session, tenant)
        seen = await session.scalar(scope.select(Message).where(Message.external_id == inbound.wamid))
        if seen is not None:
            answered = await session.scalar(
                scope.select(AgentRun, AgentRun.id).where(AgentRun.inbound_message_id == seen.id)
            )
            if answered is None:
                queue.append((str(tenant.id), str(seen.id)))
            continue
        try:
            phone = normalize_phone("+" + inbound.wa_id)
        except ValueError:
            log.warning("WhatsApp message from an unusable number")
            continue
        convo = await _open_conversation(scope, await _lead(scope, phone, inbound.name))
        if convo.language is None:
            convo.language = detect_language(inbound.text)
        message = await add_message(
            scope, convo, role="customer", text=inbound.text, external_id=inbound.wamid
        )
        queue.append((str(tenant.id), str(message.id)))
    return queue


async def _lead(scope: TenantScope, phone: str, name: str | None) -> Lead:
    lead = await scope.session.scalar(scope.select(Lead).where(Lead.phone == phone))
    if lead is None:
        lead = scope.add(Lead(name=name, phone=phone, source="whatsapp"))
        await scope.session.flush()
    elif not lead.name and name:
        lead.name = name
    return lead


async def _open_conversation(scope: TenantScope, lead: Lead) -> Conversation:
    """The lead's latest WhatsApp conversation unless it was closed; then a new one."""
    convo = await scope.session.scalar(
        scope.select(Conversation)
        .where(Conversation.lead_id == lead.id, Conversation.channel == "whatsapp")
        .order_by(Conversation.created_at.desc())
        .limit(1)
    )
    if convo is None or convo.status == "closed":
        convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
        await scope.session.flush()
    return convo


async def apply_statuses(session: AsyncSession, statuses: list[wa.Status]) -> None:
    """Delivery updates. They can arrive out of order: a status never goes back (read stays read)."""
    for update in statuses:
        message = await session.scalar(
            select(Message)
            .join(Tenant, Tenant.id == Message.tenant_id)
            .where(
                Message.external_id == update.wamid,
                Tenant.whatsapp_phone_number_id == update.phone_number_id,
            )
        )
        if message is None:
            if update.status == "failed":  # not one of ours (e.g. a test from Meta's dashboard): say why
                log.warning("WhatsApp couldn't deliver message %s: %s", update.wamid, update.error)
            continue
        if update.status == "failed":
            if message.delivery_status != "read":
                message.delivery_status = "failed"
                message.delivery_error = update.error or "WhatsApp couldn't deliver it"
        elif update.status in _RANK and _RANK[update.status] > _RANK.get(message.delivery_status or "", -1):
            message.delivery_status, message.delivery_error = update.status, None


# ---- Out -----------------------------------------------------------------------------------------


async def send_message(session: AsyncSession, tenant_id: str, message_id: str) -> None:
    """Send one reply from the outbox. Raises WhatsAppError(retryable=True) to be tried again."""
    tenant = await session.get(Tenant, UUID(tenant_id))
    if tenant is None:
        return
    scope = TenantScope(session, tenant)
    message = await scope.get(Message, UUID(message_id))
    if message is None or message.delivery_status != "pending":
        return  # gone, or already sent (a task can run twice)
    convo = await scope.get(Conversation, message.conversation_id)
    lead = await scope.get(Lead, convo.lead_id) if convo else None
    problem = None
    if not tenant.whatsapp_phone_number_id or not get_settings().whatsapp_access_token:
        problem = NOT_CONNECTED
    elif lead is None or not lead.phone:
        problem = "Not sent: this lead has no phone number."
    else:
        last_heard = await session.scalar(
            select(func.max(Message.created_at)).where(
                Message.conversation_id == message.conversation_id, Message.role == "customer"
            )
        )
        if last_heard is None or datetime.now(UTC) - last_heard > WINDOW:
            problem = OUTSIDE_WINDOW
    if problem is None:
        try:
            wamid = await wa.send_text(tenant.whatsapp_phone_number_id, lead.phone, message.text)
        except wa.WhatsAppError as error:
            if error.retryable:
                raise
            problem = f"Not sent: {error.message}"
        else:
            message.external_id, message.delivery_status, message.delivery_error = wamid, "sent", None
    if problem is not None:
        message.delivery_status, message.delivery_error = "failed", problem
    await session.commit()


async def give_up(session: AsyncSession, tenant_id: str, message_id: str, reason: str) -> None:
    """Sending kept failing: say so on the message."""
    tenant = await session.get(Tenant, UUID(tenant_id))
    message = await TenantScope(session, tenant).get(Message, UUID(message_id)) if tenant else None
    if message is not None and message.delivery_status == "pending":
        message.delivery_status, message.delivery_error = "failed", f"Not sent: {reason}"
        await session.commit()


# ---- Settings ------------------------------------------------------------------------------------


async def set_phone_number_id(scope: TenantScope, phone_number_id: str | None) -> None:
    if phone_number_id:
        taken = await scope.session.scalar(
            select(Tenant.id).where(
                Tenant.whatsapp_phone_number_id == phone_number_id, Tenant.id != scope.tenant_id
            )
        )
        if taken is not None:
            raise Conflict("Another business already uses this WhatsApp number")
    scope.tenant.whatsapp_phone_number_id = phone_number_id
