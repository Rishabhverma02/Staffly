"""Approvals: questions only the team can answer.

When a customer asks for a discount or an offer, a price or payment term the documents don't have, a
promise (possession date, approvals, refunds), complains, or asks anything else the documents don't
answer, the AI replies at once that the team will get back to them, and keeps the chat. The question
waits here (see `pipeline._ask_team`; one open question per chat). The team then:

- answers it: the answer goes to the customer as a message from the team, and the AI builds on it;
- takes over: the chat opens for a person, and the AI pauses until it's handed back;
- dismisses it: no answer needed.

Answering from the chat itself (inbox or test chat) closes the question too. The question and the
team's answer are kept together: what the AI learns from later (CP11).
"""

from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import func

from app.core.tenancy import TenantScope
from app.db.models import Approval, Conversation, Lead, Message
from app.schemas.approvals import ApprovalOut, ContextMessage
from app.services.conversations import add_message, get_conversation
from app.services.errors import Conflict, Invalid, NotFound

# What Recently decided lists. sent / edited: replies approved in the first version of CP8.
FINAL_DECISIONS = ("answered", "taken_over", "dismissed", "sent", "edited")
CONTEXT_MESSAGES = 6  # how much of the chat a card shows

Shown = Literal["pending", "decided"]


async def count_pending(scope: TenantScope) -> int:
    return (
        await scope.session.scalar(scope.select(Approval, func.count()).where(Approval.status == "pending"))
        or 0
    )


async def list_approvals(scope: TenantScope, shown: Shown = "pending", limit: int = 50) -> list[ApprovalOut]:
    query = scope.select(Approval)
    if shown == "pending":
        query = query.where(Approval.status == "pending").order_by(Approval.created_at.desc(), Approval.id)
    else:
        query = query.where(Approval.decision.in_(FINAL_DECISIONS)).order_by(Approval.decided_at.desc())
    rows = list(await scope.session.scalars(query.limit(limit)))
    return [await to_out(scope, a) for a in rows]


async def get_approval(scope: TenantScope, approval_id: UUID) -> Approval:
    approval = await scope.get(Approval, approval_id)
    if approval is None:
        raise NotFound("Question not found")
    return approval


async def to_out(scope: TenantScope, approval: Approval) -> ApprovalOut:
    lead = await scope.get(Lead, approval.lead_id)
    query = scope.select(Message).where(
        Message.conversation_id == approval.conversation_id,
        Message.role.in_(("customer", "agent", "human")),
    )
    if approval.decided_at is not None:  # the chat as it was when the team decided
        query = query.where(Message.created_at <= approval.decided_at)
    context = list(
        await scope.session.scalars(
            query.order_by(Message.created_at.desc(), Message.id.desc()).limit(CONTEXT_MESSAGES)
        )
    )
    return ApprovalOut(
        id=approval.id,
        kind=approval.kind,
        risk=approval.risk,
        status=approval.status,
        decision=approval.decision,
        summary=approval.summary,
        question=approval.question,
        draft=approval.draft,
        final_text=approval.final_text,
        lead_id=approval.lead_id,
        lead_name=(lead.name if lead else None) or "Unknown",
        is_test=bool(lead and lead.is_test),
        conversation_id=approval.conversation_id,
        context=[ContextMessage.model_validate(m) for m in reversed(context)],
        created_at=approval.created_at,
        decided_at=approval.decided_at,
    )


async def _open(scope: TenantScope, approval_id: UUID) -> tuple[Approval, Conversation]:
    approval = await get_approval(scope, approval_id)
    if approval.status != "pending":
        raise Conflict("This question was already dealt with")
    return approval, await get_conversation(scope, approval.conversation_id)


def _decided(approval: Approval, decision: str, *, status: str) -> None:
    approval.status, approval.decision, approval.decided_at = status, decision, datetime.now(UTC)


async def answer(scope: TenantScope, approval_id: UUID, text: str) -> Approval:
    """Send the team's answer to the customer. The AI keeps the chat and builds on it."""
    approval, convo = await _open(scope, approval_id)
    if not (text := text.strip()):
        raise Invalid("Write an answer first")
    message = await add_message(scope, convo, role="human", text=text)
    approval.final_text, approval.sent_message_id = text, message.id
    _decided(approval, "answered", status="approved")
    await scope.session.flush()
    return approval


async def take_over(scope: TenantScope, approval_id: UUID) -> Approval:
    """A person replies from the chat; the AI pauses until it's handed back."""
    approval, convo = await _open(scope, approval_id)
    _decided(approval, "taken_over", status="rejected")
    if convo.status != "closed":
        convo.status = "needs_human"
    await scope.session.flush()
    return approval


async def dismiss(scope: TenantScope, approval_id: UUID) -> Approval:
    """No answer needed (the customer moved on, or it was answered elsewhere)."""
    approval, _ = await _open(scope, approval_id)
    _decided(approval, "dismissed", status="rejected")
    await scope.session.flush()
    return approval
