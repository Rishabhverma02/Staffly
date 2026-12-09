"""Approvals: AI replies held for the team before they're sent (CP8).

A reply is held when the business reviews every reply, or when it's sensitive (a discount request, a
price, payment or promise that isn't in the documents, a complaint): see `pipeline._review_kind`. The
team then:

- approves it, as written or edited: it's sent, and a visit it proposed is booked;
- sends it back with a note: the AI writes it again following the note, and the new draft is held too;
- takes over: nothing is sent and the chat goes to a person.

Every decision keeps the draft, what was sent and the note together: the corrections the AI learns from
later (CP11). A draft waiting when the customer writes again is replaced by a fresh one (`superseded`).
"""

from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy import func

from app.calendar.slots import parse_slot_key, when_label
from app.core.tenancy import TenantScope
from app.db.models import AgentRun, Approval, Conversation, Lead, Message
from app.schemas.approvals import ApprovalOut, ContextMessage
from app.services import bookings
from app.services.conversations import add_message, get_conversation
from app.services.errors import Conflict, NotFound
from app.services.pipeline import carry_out_visit, run_agents

CONTEXT_MESSAGES = 6  # how much of the chat the queue shows above a draft

Shown = Literal["pending", "decided"]


async def count_pending(scope: TenantScope) -> int:
    return (
        await scope.session.scalar(scope.select(Approval, func.count()).where(Approval.status == "pending"))
        or 0
    )


async def list_approvals(scope: TenantScope, shown: Shown = "pending", limit: int = 50) -> list[ApprovalOut]:
    query = scope.select(Approval)
    if shown == "pending":
        query = query.where(Approval.status == "pending").order_by(Approval.created_at)
    else:  # superseded drafts were never decided by anyone: they'd only clutter the history
        query = query.where(Approval.status.in_(("approved", "rejected"))).order_by(
            Approval.decided_at.desc()
        )
    rows = list(await scope.session.scalars(query.limit(limit)))
    return [await to_out(scope, a) for a in rows]


async def get_approval(scope: TenantScope, approval_id: UUID) -> Approval:
    approval = await scope.get(Approval, approval_id)
    if approval is None:
        raise NotFound("Approval not found")
    return approval


async def to_out(scope: TenantScope, approval: Approval) -> ApprovalOut:
    lead = await scope.get(Lead, approval.lead_id)
    context = list(
        await scope.session.scalars(
            scope.select(Message)
            .where(
                Message.conversation_id == approval.conversation_id,
                Message.created_at <= approval.created_at,
                Message.role.in_(("customer", "agent", "human")),
            )
            .order_by(Message.created_at.desc(), Message.id.desc())
            .limit(CONTEXT_MESSAGES)
        )
    )
    return ApprovalOut(
        id=approval.id,
        kind=approval.kind,
        risk=approval.risk,
        status=approval.status,
        decision=approval.decision,
        summary=approval.summary,
        reason=approval.reason,
        requested_by=approval.requested_by,
        draft=approval.draft,
        final_text=approval.final_text,
        note=approval.note,
        visit=await _visit_label(scope, (approval.proposed_action or {}).get("visit")),
        lead_id=approval.lead_id,
        lead_name=(lead.name if lead else None) or "Unknown",
        is_test=bool(lead and lead.is_test),
        conversation_id=approval.conversation_id,
        context=[ContextMessage.model_validate(m) for m in reversed(context)],
        created_at=approval.created_at,
        decided_at=approval.decided_at,
    )


async def _visit_label(scope: TenantScope, visit: dict | None) -> str | None:
    """What approving would do to the customer's visit, in words: "Book Fri 11 Dec, 3:00 pm at …"."""
    if not visit:
        return None
    if visit.get("action") == "cancel":
        return "Cancel their visit"
    hours, _ = await bookings.free(scope)
    start = parse_slot_key(visit.get("slot"), hours)
    when = when_label(start, hours, bookings.now()) if start else visit.get("slot")
    where = f" at {visit['project']}" if visit.get("project") else ""
    return f"{'Move their visit to' if visit.get('action') == 'move' else 'Book a visit'} {when}{where}"


async def _pending(scope: TenantScope, approval_id: UUID) -> tuple[Approval, Conversation, Lead]:
    approval = await get_approval(scope, approval_id)
    if approval.status != "pending":
        raise Conflict(
            "A newer message from the customer replaced this draft"
            if approval.status == "superseded"
            else "This draft was already decided"
        )
    convo = await get_conversation(scope, approval.conversation_id)
    lead = await scope.get(Lead, approval.lead_id)
    if lead is None:
        raise NotFound("Lead not found")
    return approval, convo, lead


def _decided(approval: Approval, decision: str, *, status: str) -> None:
    approval.status, approval.decision, approval.decided_at = status, decision, datetime.now(UTC)


async def approve(scope: TenantScope, approval_id: UUID, text: str | None = None) -> Approval:
    """Send the draft (or the team's edit of it) and carry out the visit it proposed."""
    approval, convo, lead = await _pending(scope, approval_id)
    final = (text or "").strip() or approval.draft
    edited = final != approval.draft.strip()
    if visit := (approval.proposed_action or {}).get("visit"):
        if problem := await carry_out_visit(scope, lead, convo, visit):
            raise Conflict(f"Couldn't book the visit: {problem}. Send it back with a note, or take over.")
    message = await add_message(
        scope,
        convo,
        role="human" if edited else "agent",  # an edited reply is the team's words
        agent=None if edited else approval.requested_by,
        text=final,
        citations=None if edited else ((approval.proposed_action or {}).get("citations") or None),
        trace_id=str(approval.run_id) if approval.run_id and not edited else None,
    )
    if approval.run_id and (run := await scope.get(AgentRun, approval.run_id)):
        run.reply_message_id = message.id
    approval.final_text, approval.sent_message_id = final, message.id
    _decided(approval, "edited" if edited else "sent", status="approved")
    await scope.session.flush()
    return approval


async def rewrite(scope: TenantScope, approval_id: UUID, note: str) -> Approval | None:
    """Send the draft back with a note: the AI writes it again, and the new draft waits here too.

    Returns the new draft, or None if the AI couldn't write one (the chat then goes to a person)."""
    approval, convo, _ = await _pending(scope, approval_id)
    approval.note = note.strip()
    _decided(approval, "rewrite", status="rejected")
    inbound = None
    if approval.run_id and (run := await scope.get(AgentRun, approval.run_id)) and run.inbound_message_id:
        inbound = await scope.get(Message, run.inbound_message_id)
    if inbound is None:  # its trace is gone: answer the customer's latest message
        inbound = await scope.session.scalar(
            scope.select(Message)
            .where(Message.conversation_id == convo.id, Message.role == "customer")
            .order_by(Message.created_at.desc())
            .limit(1)
        )
    if inbound is None:
        raise Conflict("The customer's message is gone")
    _, _, new = await run_agents(scope, convo, inbound, rewrite=approval)
    await scope.session.flush()
    return new


async def take_over(scope: TenantScope, approval_id: UUID) -> Approval:
    """Nothing is sent: a person replies to the customer from the inbox."""
    approval, convo, _ = await _pending(scope, approval_id)
    _decided(approval, "taken_over", status="rejected")
    if convo.status != "closed":
        convo.status = "needs_human"
    await scope.session.flush()
    return approval
