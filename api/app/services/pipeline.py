"""The message pipeline: what happens when a customer writes.

    customer message ─▶ store (dedupe by channel id) ─▶ AI allowed here? ──no──▶ trace "skipped"
                                                           │ yes
                                         run agents (guardrails ▶ router ▶ agent)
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
from app.core.tenancy import TenantScope
from app.db.models import AgentRun, Conversation, Lead, Message
from app.guardrails.pii import mask_pii
from app.services.conversations import add_message

log = logging.getLogger(__name__)

HISTORY_MESSAGES = 20  # how much of the conversation the agents see
_ROLE_FOR_AGENTS = {"customer": "user", "agent": "assistant", "human": "assistant"}

BLOCKED_NOTE = "This message looked unsafe, so the AI stopped and handed the chat to a person."
ERROR_NOTE = "The AI couldn't reply to this message. Please take over."


@dataclass
class PipelineResult:
    customer_message: Message
    reply: Message | None
    run: AgentRun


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
    message = await add_message(scope, convo, role="customer", text=text, external_id=external_id)
    if convo.language is None:
        convo.language = detect_language(text)
    run, reply = await run_agents(scope, convo, message)
    return PipelineResult(customer_message=message, reply=reply, run=run)


async def run_agents(
    scope: TenantScope, convo: Conversation, inbound: Message
) -> tuple[AgentRun, Message | None]:
    """Run the agents for one stored customer message. Always records a trace."""
    run = scope.add(
        AgentRun(
            conversation_id=convo.id,
            inbound_message_id=inbound.id,
            status="ok",
            steps=[],
            created_at=datetime.now(UTC),  # set here: the DB's now() is the same for a whole transaction
        )
    )

    if convo.status != "ai_handling":
        # A person has this chat (or it's closed): the AI stays quiet, and the trace says why.
        run.status = "skipped"
        run.steps = [_step("pipeline", f"AI paused: conversation is {convo.status.replace('_', ' ')}")]
        await scope.session.flush()
        return run, None

    lead = await scope.get(Lead, convo.lead_id)
    try:
        result = await run_graph(
            {
                "tenant_id": str(scope.tenant_id),
                "lead_id": str(convo.lead_id),
                "language": convo.language or "en",
                "messages": await _history(scope, convo),
                "qualification": dict(lead.qualification) if lead else {},
            }
        )
    except GraphFailed as failure:
        log.exception("Agent run failed for conversation %s", convo.id)
        _fill(run, failure.run)
        run.status, run.error = "error", str(failure)
        convo.status = "needs_human"
        await add_message(scope, convo, role="system", text=ERROR_NOTE)
        await scope.session.flush()
        return run, None

    _fill(run, result)
    await scope.session.flush()  # the run needs its id before the reply points at it
    reply = None
    if result.reply:
        agent = result.replied_by if result.replied_by in ("sales", "support", "scheduler") else None
        reply = await add_message(
            scope, convo, role="agent", agent=agent, text=result.reply, trace_id=str(run.id)
        )
        run.reply_message_id = reply.id
    if result.blocked:
        run.status = "blocked"
        convo.status = "needs_human"
        await add_message(scope, convo, role="system", text=BLOCKED_NOTE)
    await scope.session.flush()
    return run, reply


async def _history(scope: TenantScope, convo: Conversation) -> list[dict[str, str]]:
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


def _step(name: str, detail: str) -> dict:
    return {"kind": "agent", "name": name, "detail": detail, "durationMs": 0, "status": "ok"}
