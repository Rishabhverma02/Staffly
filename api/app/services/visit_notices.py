"""Telling a customer that the team moved or cancelled their visit.

The message is written by the LLM in the persona's voice, like every message a customer gets. If no
message can be written (no model, or it failed), nothing is sent: the chat gets a note asking the team
to tell the customer themselves.
"""

import logging

from app.agents.llm import get_models
from app.agents.prompts import MAX_REPLY_CHARS, WrittenMessage, visit_notice_messages
from app.calendar.slots import when_label
from app.core.templates import get_template
from app.core.tenancy import TenantScope
from app.db.models import Booking, Conversation, Message, Project
from app.schemas.tenant import Persona
from app.services import bookings
from app.services.conversations import add_message
from app.services.pipeline import conversation_history

log = logging.getLogger(__name__)

TELL_THEM_NOTE = (
    "The {booking} was {change}, but the AI couldn't write to the customer ({reason}). Please tell them."
)


async def _conversation(scope: TenantScope, booking: Booking) -> Conversation | None:
    """The chat the visit was booked in, or the lead's latest chat."""
    if booking.conversation_id:
        convo = await scope.get(Conversation, booking.conversation_id)
        if convo is not None:
            return convo
    return await scope.session.scalar(
        scope.select(Conversation)
        .where(Conversation.lead_id == booking.lead_id)
        .order_by(Conversation.updated_at.desc())
        .limit(1)
    )


async def tell_customer(scope: TenantScope, booking: Booking, change: str, *, old_start) -> Message | None:
    """Write to the customer about the change. Returns the message, or None if a person must do it."""
    convo = await _conversation(scope, booking)
    if convo is None:
        return None  # no chat with this lead yet: the team contacts them directly
    tenant = scope.tenant
    template = get_template(tenant.template_id)
    hours = bookings.visit_settings(tenant).to_hours()
    at = bookings.now()
    project = await scope.get(Project, booking.project_id) if booking.project_id else None
    verb = "moved" if change == "moved" else "cancelled"

    def note(reason: str) -> str:
        return TELL_THEM_NOTE.format(booking=template.booking_noun, change=verb, reason=reason)

    models = get_models()
    if models is None:
        await add_message(scope, convo, role="system", text=note("no AI model is set up"))
        return None
    messages = visit_notice_messages(
        business=tenant.name,
        template=template,
        language=convo.language or "en",
        persona=Persona.model_validate(tenant.persona or {}),
        history=await conversation_history(scope, convo),
        change=change,
        old=when_label(old_start, hours, at),
        new=when_label(booking.starts_at, hours, at) if change == "moved" else None,
        project=project.name if project else None,
        note=booking.note,
    )
    try:
        written, _ = await models.main.structured(WrittenMessage, messages)
    except Exception as error:
        log.warning("Writing the visit notice failed", exc_info=True)
        await add_message(scope, convo, role="system", text=note(type(error).__name__))
        return None
    text = written.reply.strip()[:MAX_REPLY_CHARS]
    if not text:
        await add_message(scope, convo, role="system", text=note("it wrote nothing"))
        return None
    return await add_message(scope, convo, role="agent", agent="scheduler", text=text)
