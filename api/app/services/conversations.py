"""Conversation and message operations. Every function works inside one business through a TenantScope.

add_message() is the single way messages are stored, so the AI pipeline (CP4) and the WhatsApp
webhook (CP9) get the same bookkeeping: conversation activity time and the lead's first-reply time.
"""

from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import distinct_on

from app.channels import outbox
from app.core.tenancy import TenantScope
from app.db.models import Approval, Conversation, Lead, Message
from app.schemas import (
    AgentName,
    Channel,
    ConversationCreate,
    ConversationDetail,
    ConversationOut,
    ConversationStatus,
    ConversationUpdate,
    LeadSummary,
    MessageOut,
    MessageRole,
)
from app.services.errors import NotFound
from app.services.leads import get_lead

REPLY_ROLES = {"agent", "human"}


async def get_conversation(scope: TenantScope, conversation_id: UUID) -> Conversation:
    convo = await scope.get(Conversation, conversation_id)
    if convo is None:
        raise NotFound("Conversation not found")
    return convo


async def _last_messages(scope: TenantScope, conversation_ids: list[UUID]) -> dict[UUID, Message]:
    if not conversation_ids:
        return {}
    rows = await scope.session.scalars(
        scope.select(Message)
        .where(Message.conversation_id.in_(conversation_ids))
        .ext(distinct_on(Message.conversation_id))
        .order_by(Message.conversation_id, Message.created_at.desc(), Message.id.desc())
    )
    return {m.conversation_id: m for m in rows}


async def _to_out(scope: TenantScope, convos: list[Conversation]) -> list[ConversationOut]:
    lead_ids = {c.lead_id for c in convos}
    leads = {
        lead.id: lead for lead in await scope.session.scalars(scope.select(Lead).where(Lead.id.in_(lead_ids)))
    }
    last = await _last_messages(scope, [c.id for c in convos])
    return [
        ConversationOut(
            id=c.id,
            lead_id=c.lead_id,
            channel=c.channel,
            language=c.language,
            status=c.status,
            created_at=c.created_at,
            updated_at=c.updated_at,
            lead=LeadSummary.model_validate(leads[c.lead_id]),
            last_message=MessageOut.model_validate(last[c.id]) if c.id in last else None,
        )
        for c in convos
    ]


async def list_conversations(
    scope: TenantScope,
    *,
    status: ConversationStatus | None = None,
    channel: Channel | None = None,
    lead_id: UUID | None = None,
    test: bool = False,
    limit: int = 50,
    offset: int = 0,
) -> tuple[list[ConversationOut], int]:
    """The inbox. `test=True` lists the dashboard's test chats instead of real conversations."""
    filters = [Conversation.lead_id.in_(scope.select(Lead, Lead.id).where(Lead.is_test.is_(test)))]
    if status:
        filters.append(Conversation.status == status)
    if channel:
        filters.append(Conversation.channel == channel)
    if lead_id:
        filters.append(Conversation.lead_id == lead_id)

    total = await scope.session.scalar(
        scope.select(Conversation, func.count(Conversation.id)).where(*filters)
    )
    convos = list(
        await scope.session.scalars(
            scope.select(Conversation)
            .where(*filters)
            .order_by(Conversation.updated_at.desc(), Conversation.id)
            .limit(limit)
            .offset(offset)
        )
    )
    return await _to_out(scope, convos), total or 0


async def conversation_detail(scope: TenantScope, conversation_id: UUID) -> ConversationDetail:
    convo = await get_conversation(scope, conversation_id)
    # Fresh from the database: a change in this request may have left a server-set column (updated_at)
    # unloaded, and reading it later would need IO where none is allowed. Seen when a reply was held.
    await scope.session.refresh(convo)
    (out,) = await _to_out(scope, [convo])
    messages = await scope.session.scalars(
        scope.select(Message)
        .where(Message.conversation_id == convo.id)
        .order_by(Message.created_at, Message.id)
    )
    return ConversationDetail(**out.model_dump(), messages=[MessageOut.model_validate(m) for m in messages])


async def create_conversation(scope: TenantScope, data: ConversationCreate) -> Conversation:
    await get_lead(scope, data.lead_id)  # 404 if the lead isn't in this business
    convo = scope.add(Conversation(lead_id=data.lead_id, channel=data.channel))
    await scope.session.flush()
    await scope.session.refresh(convo)
    return convo


async def update_conversation(
    scope: TenantScope, conversation_id: UUID, data: ConversationUpdate
) -> Conversation:
    convo = await get_conversation(scope, conversation_id)
    for field, value in data.model_dump(by_alias=False, exclude_unset=True, exclude_none=True).items():
        setattr(convo, field, value)
    await scope.session.flush()
    await scope.session.refresh(convo)
    return convo


async def _record_first_reply(scope: TenantScope, convo: Conversation, replied_at: datetime) -> None:
    """Set the lead's first-reply time once: from its first customer message to the first reply."""
    lead = await scope.get(Lead, convo.lead_id)
    if lead is None or lead.first_reply_seconds is not None:
        return
    first_customer_at = await scope.session.scalar(
        select(func.min(Message.created_at)).where(
            Message.conversation_id == convo.id, Message.role == "customer"
        )
    )
    if first_customer_at is not None:
        lead.first_reply_seconds = max(0, round((replied_at - first_customer_at).total_seconds()))


async def add_message(
    scope: TenantScope,
    convo: Conversation,
    *,
    role: MessageRole,
    text: str,
    agent: AgentName | None = None,
    external_id: str | None = None,
    citations: list[dict] | None = None,
    trace_id: str | None = None,
) -> Message:
    # Set here, not by the DB (whose now() is fixed for the whole transaction), and kept strictly after
    # the previous message: the clock can return the same time twice, and order must never be a coin toss.
    now = datetime.now(UTC)
    previous = await scope.session.scalar(
        select(func.max(Message.created_at)).where(Message.conversation_id == convo.id)
    )
    if previous is not None and now <= previous:
        now = previous + timedelta(microseconds=1)
    message = scope.add(
        Message(
            conversation_id=convo.id,
            role=role,
            agent=agent,
            text=text,
            external_id=external_id,
            citations=citations,
            trace_id=trace_id,
            created_at=now,
        )
    )
    convo.updated_at = now  # the conversation moves to the top of the inbox
    if role in REPLY_ROLES and convo.channel == "whatsapp" and scope.tenant.whatsapp_phone_number_id:
        message.delivery_status = "pending"  # sent by the worker once this is saved (channels/outbox.py)
    await scope.session.flush()
    if message.delivery_status == "pending":
        outbox.add(scope.session.sync_session, str(scope.tenant_id), str(message.id))
    if role in REPLY_ROLES:
        await _record_first_reply(scope, convo, now)
    return message


async def reply_as_human(scope: TenantScope, conversation_id: UUID, text: str) -> Message:
    """A person replies from the dashboard. The AI pauses on this conversation until it's handed back."""
    convo = await get_conversation(scope, conversation_id)
    message = await add_message(scope, convo, role="human", text=text)
    if convo.status != "closed":
        convo.status = "human_handling"
    # The team answered in the chat: a question waiting in Approvals is answered by this message
    for approval in await scope.session.scalars(
        scope.select(Approval).where(Approval.conversation_id == convo.id, Approval.status == "pending")
    ):
        approval.final_text, approval.sent_message_id = text, message.id
        approval.status, approval.decision, approval.decided_at = "approved", "answered", datetime.now(UTC)
    await scope.session.flush()
    return message
