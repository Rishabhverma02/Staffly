"""Read agent runs (traces) for the Traces page and the test chat."""

from uuid import UUID

from sqlalchemy import func
from sqlalchemy.orm import aliased

from app.core.tenancy import TenantScope
from app.db.models import AgentRun, Conversation, Lead, Message
from app.guardrails.pii import mask_pii
from app.schemas import AgentRunOut, TraceStep
from app.services.errors import NotFound

Inbound = aliased(Message)
Reply = aliased(Message)


def _query(scope: TenantScope):
    return (
        scope.select(AgentRun, AgentRun, Lead.name, Inbound.text, Reply.text)
        .join(Conversation, Conversation.id == AgentRun.conversation_id)
        .join(Lead, Lead.id == Conversation.lead_id)
        .outerjoin(Inbound, Inbound.id == AgentRun.inbound_message_id)
        .outerjoin(Reply, Reply.id == AgentRun.reply_message_id)
    )


def _out(run: AgentRun, lead_name: str | None, inbound: str | None, reply: str | None) -> AgentRunOut:
    return AgentRunOut(
        id=run.id,
        conversation_id=run.conversation_id,
        lead_name=lead_name,
        status=run.status,
        intent=run.intent,
        agent=run.agent,
        input=mask_pii(inbound) if inbound is not None else None,
        output=reply,
        steps=[TraceStep.model_validate(s) for s in run.steps],
        total_ms=run.total_ms,
        cost_inr=run.cost_inr,
        error=run.error,
        created_at=run.created_at,
    )


async def list_traces(
    scope: TenantScope, *, conversation_id: UUID | None = None, limit: int = 50, offset: int = 0
) -> tuple[list[AgentRunOut], int]:
    filters = [AgentRun.conversation_id == conversation_id] if conversation_id else []
    total = await scope.session.scalar(scope.select(AgentRun, func.count(AgentRun.id)).where(*filters))
    rows = await scope.session.execute(
        _query(scope)
        .where(*filters)
        .order_by(AgentRun.created_at.desc(), AgentRun.id)
        .limit(limit)
        .offset(offset)
    )
    return [_out(*row) for row in rows], total or 0


async def get_trace(scope: TenantScope, run_id: UUID) -> AgentRunOut:
    row = (await scope.session.execute(_query(scope).where(AgentRun.id == run_id))).first()
    if row is None:
        raise NotFound("Trace not found")
    return _out(*row)
