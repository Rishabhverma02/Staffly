"""The message pipeline: what happens when a customer writes.

    customer message ─▶ store (dedupe by channel id) ─▶ AI allowed here? ──no──▶ trace "skipped"
                                                           │ yes
        run agents (guardrails ▶ router ▶ knowledge search ▶ project matching ▶ free slots ▶ agent)
                                                           │
                needs review (Settings → Reply review)? ──yes──▶ held in Approvals: nothing sent yet
                                                           │ no
                       a visit the agent booked is saved first: if that fails, no reply is sent
                                                           │
                         reply stored + trace ◀── ok ──────┼── blocked / error ──▶ chat goes to a person

Every channel uses it: the dashboard's test chat now, WhatsApp (CP9) through the Celery worker.
Failures never lose the customer's message, and always leave a trace and a person in charge.
"""

import logging
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy import select

from app.agents.language import detect_language
from app.agents.runner import GraphFailed, GraphRun, run_graph
from app.catalog.extraction import name_key
from app.core.templates import get_template
from app.core.tenancy import TenantScope
from app.db.models import AgentRun, Approval, Conversation, Lead, Message, Project, Tenant
from app.guardrails.pii import mask_pii
from app.knowledge.search import SNIPPET_CHARS
from app.services import bookings
from app.services.conversations import add_message
from app.services.errors import ServiceError
from app.services.knowledge import scoped_search
from app.services.projects import active_projects

log = logging.getLogger(__name__)

HISTORY_MESSAGES = 20  # how much of the conversation the agents see
_ROLE_FOR_AGENTS = {"customer": "user", "agent": "assistant", "human": "assistant"}

BLOCKED_NOTE = "This message looked unsafe, so the AI stopped and handed the chat to a person."
ERROR_NOTE = "The AI couldn't reply to this message. Please take over."
HANDOFF_NOTE = "The AI handed this chat to a person: {reason}"
NO_REPLY_NOTE = "The AI didn't reply ({reason}). Please take over."
_SCORES = {"hot", "warm", "cold"}


# Why a reply is held for the team (Approvals), shown in the queue, and how risky sending it would be.
REVIEW_KINDS = {
    "discount": ("Asked for a discount or a better price", "high"),
    "payment": ("States a price or payment term that isn't in your documents", "medium"),
    "commitment": ("Makes a promise that isn't in your documents", "medium"),
    "complaint": ("The customer is unhappy", "medium"),
    "every_reply": ("Every reply is checked before it's sent", "low"),
}


@dataclass
class PipelineResult:
    customer_message: Message
    reply: Message | None
    run: AgentRun
    approval: Approval | None = None  # the reply held for the team, when it needs review


async def handle_customer_message(
    scope: TenantScope, convo: Conversation, text: str, *, external_id: str | None = None
) -> PipelineResult | None:
    """Store a customer's message and let the agents answer it.

    Returns None when the message was already received (channels retry deliveries).
    """
    if external_id is not None:
        seen = await scope.session.scalar(select(Message.id).where(Message.external_id == external_id))
        if seen is not None:
            return None
    if convo.language is None:  # before the message is saved, so they're written together
        convo.language = detect_language(text)
    message = await add_message(scope, convo, role="customer", text=text, external_id=external_id)
    run, reply, approval = await run_agents(scope, convo, message)
    return PipelineResult(customer_message=message, reply=reply, run=run, approval=approval)


async def run_agents(
    scope: TenantScope, convo: Conversation, inbound: Message, *, rewrite: Approval | None = None
) -> tuple[AgentRun, Message | None, Approval | None]:
    """Run the agents for one stored customer message. Always records a trace.

    `rewrite` is a held draft the team sent back with a note: the agents write it again following the
    note, and the new draft is held for the team too.
    """
    run = scope.add(
        AgentRun(
            conversation_id=convo.id,
            inbound_message_id=inbound.id,
            status="ok",
            steps=[],
            created_at=datetime.now(UTC),  # set here: the DB's now() is the same for a whole transaction
        )
    )

    if convo.status != "ai_handling" and rewrite is None:
        # A person has this chat (or it's closed): the AI stays quiet, and the trace says why.
        run.status = "skipped"
        run.steps = [_step("pipeline", f"AI paused: conversation is {convo.status.replace('_', ' ')}")]
        await scope.session.flush()
        return run, None, None
    if rewrite is None:
        await _supersede_drafts(scope, convo)  # a newer message: a held draft would answer the old one

    lead = await scope.get(Lead, convo.lead_id)
    tenant = await scope.session.get(Tenant, scope.tenant_id)
    try:
        result = await run_graph(
            {
                "tenant_id": str(scope.tenant_id),
                "lead_id": str(convo.lead_id),
                "business_name": tenant.name if tenant else "the business",
                "persona": dict(tenant.persona or {}) if tenant else {},
                "customer_name": _first_name(lead),
                "template_id": tenant.template_id if tenant else "real-estate",
                "language": detect_language(inbound.text),  # reply in the language of this message
                "messages": await conversation_history(scope, convo),
                "qualification": dict(lead.qualification) if lead else {},
                "known_interests": list(lead.interests or []) if lead else [],
                "team_note": rewrite.note if rewrite else None,
                "previous_draft": rewrite.draft if rewrite else None,
            },
            knowledge=scoped_search(scope),
            catalog=lambda: active_projects(scope),
            calendar=lambda: bookings.calendar_view(scope, convo.lead_id),
        )
    except GraphFailed as failure:
        log.exception("Agent run failed for conversation %s", convo.id)
        _fill(run, failure.run)
        run.status, run.error = "error", str(failure)
        convo.status = "needs_human"
        await add_message(scope, convo, role="system", text=ERROR_NOTE)
        await scope.session.flush()
        return run, None, None

    _fill(run, result)
    await scope.session.flush()  # the run needs its id before the reply points at it
    approval = None
    review = _review_kind(tenant, result, rewrite)
    if review and result.reply and lead is not None and not result.blocked:
        approval = await _hold(scope, convo, lead, run, result, review)
        result.state["visit"] = None  # booked only if the team approves
    elif _flagged(result) == "discount" and not result.state.get("handoff_reason"):
        # Reply review is off: a person still decides on discounts.
        result.state["handoff_reason"] = "Discount request"
    if (visit := result.state.get("visit")) and lead is not None:
        if problem := await carry_out_visit(scope, lead, convo, visit):
            # The reply says it's done, but it isn't: send nothing, and let a person sort it out.
            result.state["reply"] = ""
            result.state["handoff_reason"] = f"Couldn't book the visit: {problem}"
    reply = None
    if result.reply and approval is None:
        agent = result.replied_by if result.replied_by in ("sales", "support", "scheduler") else None
        reply = await add_message(
            scope,
            convo,
            role="agent",
            agent=agent,
            text=result.reply,
            citations=_citations(result.state) or None,
            trace_id=str(run.id),
        )
        run.reply_message_id = reply.id
    if lead is not None and tenant is not None:
        _update_lead(lead, result.state, tenant.template_id)
    if result.blocked:
        run.status = "blocked"
        convo.status = "needs_human"
        await add_message(scope, convo, role="system", text=BLOCKED_NOTE)
    elif reply is None and approval is None:  # nothing written for the customer: no stand-in, call a person
        reason = result.state.get("handoff_reason") or "no reply was written"
        run.status, run.error = "error", reason
        convo.status = "needs_human"
        await add_message(scope, convo, role="system", text=NO_REPLY_NOTE.format(reason=reason))
    elif reason := result.state.get("handoff_reason"):
        convo.status = "needs_human"
        await add_message(scope, convo, role="system", text=HANDOFF_NOTE.format(reason=reason))
    await scope.session.flush()
    return run, reply, approval


def _review_kind(tenant: Tenant | None, result: GraphRun, rewrite: Approval | None) -> str | None:
    """Why this reply must wait for the team, or None to send it now."""
    flagged = _flagged(result)
    if rewrite is not None:  # the team asked for a rewrite: they check the new draft too
        return flagged if flagged in REVIEW_KINDS else rewrite.kind
    mode = tenant.reply_review if tenant else "sensitive"
    if mode == "all":
        return flagged if flagged in REVIEW_KINDS else "every_reply"
    if mode == "sensitive" and flagged in REVIEW_KINDS:
        return flagged
    return None


def _flagged(result: GraphRun) -> str | None:
    """What makes this reply sensitive, if anything."""
    if (flagged := result.state.get("review")) in REVIEW_KINDS:
        return flagged
    if result.state.get("intent") == "negotiate":
        return "discount"  # the router saw a discount request even if the agent didn't flag it
    return None


async def _hold(
    scope: TenantScope, convo: Conversation, lead: Lead, run: AgentRun, result: GraphRun, kind: str
) -> Approval:
    """Keep the reply as a draft in Approvals instead of sending it."""
    summary, risk = REVIEW_KINDS[kind]
    agent = result.replied_by if result.replied_by in ("sales", "support", "scheduler") else "sales"
    approval = scope.add(
        Approval(
            lead_id=lead.id,
            conversation_id=convo.id,
            run_id=run.id,
            kind=kind,
            requested_by=agent,
            summary=summary,
            reason=(
                "Reply review is set to every reply."
                if kind == "every_reply"
                else "Sensitive replies wait for your approval (Settings → Reply review)."
            ),
            draft=result.reply,
            proposed_action={"visit": result.state.get("visit"), "citations": _citations(result.state)},
            risk=risk,
            status="pending",
            created_at=datetime.now(
                UTC
            ),  # after the message it answers (the DB's now() is the transaction's)
        )
    )
    await scope.session.flush()
    return approval


async def _supersede_drafts(scope: TenantScope, convo: Conversation) -> None:
    """Drafts still waiting in this chat answer an older message: the new run replaces them."""
    for approval in await scope.session.scalars(
        scope.select(Approval).where(Approval.conversation_id == convo.id, Approval.status == "pending")
    ):
        approval.status, approval.decision, approval.decided_at = (
            "superseded",
            "superseded",
            datetime.now(UTC),
        )


def _citations(state: dict) -> list[dict]:
    """The documents the reply relied on, shown under it in the inbox."""
    passages = {p["n"]: p for p in state.get("knowledge") or []}
    citations = []
    for n in state.get("sources") or []:
        if passage := passages.get(n):
            text = " ".join(passage["text"].split())
            snippet = text if len(text) <= SNIPPET_CHARS else text[: SNIPPET_CHARS - 1].rstrip() + "…"
            citations.append(
                {"docName": passage["documentName"], "documentId": passage["documentId"], "snippet": snippet}
            )
    return citations


async def carry_out_visit(scope: TenantScope, lead: Lead, convo: Conversation, visit: dict) -> str | None:
    """Book, move or cancel the visit the agent decided on. Returns why it couldn't be done, if it wasn't."""
    try:
        upcoming = await bookings.upcoming_for_lead(scope, lead.id)
        if visit["action"] == "book":
            project_id = await _project_id(scope, visit.get("project"))
            await bookings.book(
                scope, lead, visit["slot"], by="ai", conversation_id=convo.id, project_id=project_id
            )
        elif upcoming is None:
            return "they have no visit booked"
        elif visit["action"] == "move":
            await bookings.move(scope, upcoming, visit["slot"], by="ai")
        else:
            await bookings.cancel(scope, upcoming)
    except ServiceError as error:
        return error.detail
    return None


async def _project_id(scope: TenantScope, name: str | None):
    """The project the visit is for, by name as the AI wrote it; None if it isn't one of the business's."""
    if not name:
        return None
    for project_id, project_name in (
        await scope.session.execute(scope.select(Project, Project.id, Project.name))
    ).all():
        if name_key(project_name) == name_key(name):
            return project_id
    return None


def _first_name(lead: Lead | None) -> str | None:
    """The name the AI may call the customer by. Test chats use a placeholder name, so none there."""
    if lead is None or lead.is_test or not lead.name:
        return None
    return lead.name.split()[0][:40]


def _update_lead(lead: Lead, state: dict, template_id: str) -> None:
    """Save what the AI learned: qualification answers, the score, and the stage once qualified."""
    if answers := state.get("answers"):
        lead.qualification = {**(lead.qualification or {}), **answers}  # a new dict, so the change is saved
    if interests := state.get("interests"):
        lead.interests = list(dict.fromkeys([*(lead.interests or []), *interests]))[-10:]  # a new list: saved
    if state.get("score") in _SCORES:
        lead.score = state["score"]
    template = get_template(template_id)
    known = lead.qualification or {}
    if lead.stage == "new" and template.qualified_when and all(known.get(k) for k in template.qualified_when):
        lead.stage = "qualified"


async def conversation_history(scope: TenantScope, convo: Conversation) -> list[dict[str, str]]:
    """The latest messages, oldest first, in the chat format the agents expect. PII is masked."""
    rows = await scope.session.scalars(
        scope.select(Message)
        .where(Message.conversation_id == convo.id, Message.role.in_(_ROLE_FOR_AGENTS))
        .order_by(Message.created_at.desc(), Message.id.desc())
        .limit(HISTORY_MESSAGES)
    )
    return [{"role": _ROLE_FOR_AGENTS[m.role], "content": mask_pii(m.text)} for m in reversed(list(rows))]


def _fill(run: AgentRun, result: GraphRun) -> None:
    run.steps = result.steps
    run.total_ms = result.total_ms
    run.intent = result.state.get("intent")
    run.agent = result.replied_by
    run.cost_inr = round(result.cost_inr, 4)


def _step(name: str, detail: str) -> dict:
    return {"kind": "agent", "name": name, "detail": detail, "durationMs": 0, "status": "ok"}
