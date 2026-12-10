import asyncio
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.tenancy import TenantScope
from app.db.models import AgentRun, Conversation, Message, Tenant
from app.services.pipeline import run_agents
from app.workers.celery_app import celery_app


async def process_inbound(session: AsyncSession, tenant_id: str, message_id: str) -> AgentRun | None:
    """Run the agents for one stored customer message. Safe to call twice: a message is answered once."""
    tenant = await session.get(Tenant, UUID(tenant_id))
    if tenant is None or not tenant.is_active:
        return None
    scope = TenantScope(session, tenant)
    message = await scope.get(Message, UUID(message_id))
    if message is None or message.role != "customer":
        return None
    if await session.scalar(
        scope.select(AgentRun, AgentRun.id).where(AgentRun.inbound_message_id == message.id)
    ):
        return None  # already handled (Celery retried after a crash, or the task was queued twice)
    convo = await scope.get(Conversation, message.conversation_id)
    if convo is None:
        return None
    run, _reply, _approval = await run_agents(scope, convo, message)
    await session.commit()
    return run


async def _process_with_new_session(tenant_id: str, message_id: str) -> None:
    from app.db.session import SessionLocal, engine

    try:
        async with SessionLocal() as session:
            await process_inbound(session, tenant_id, message_id)
    finally:
        await engine.dispose()  # each task gets its own event loop, so don't keep pooled connections


@celery_app.task(bind=True, max_retries=3, default_retry_delay=5)
def handle_inbound_message(self, tenant_id: str, message_id: str) -> None:
    """Run the agent graph for one stored inbound message (queued by the WhatsApp webhook)."""
    try:
        asyncio.run(_process_with_new_session(tenant_id, message_id))
    except Exception as error:  # a database blip: retry; agent failures are handled inside the pipeline
        raise self.retry(exc=error) from error


async def _send(tenant_id: str, message_id: str, give_up_reason: str | None) -> None:
    from app.db.session import SessionLocal, engine
    from app.services import whatsapp

    try:
        async with SessionLocal() as session:
            if give_up_reason:
                await whatsapp.give_up(session, tenant_id, message_id, give_up_reason)
            else:
                await whatsapp.send_message(session, tenant_id, message_id)
    finally:
        await engine.dispose()


@celery_app.task(bind=True, max_retries=4, default_retry_delay=10)
def send_whatsapp_message(self, tenant_id: str, message_id: str) -> None:
    """Send one reply from the outbox (channels/outbox.py) on WhatsApp."""
    from app.channels.whatsapp import WhatsAppError

    try:
        asyncio.run(_send(tenant_id, message_id, None))
    except WhatsAppError as error:  # network, rate limit or Meta's side: try again a little later
        if self.request.retries >= self.max_retries:
            asyncio.run(_send(tenant_id, message_id, error.message))
            return
        raise self.retry(exc=error, countdown=10 * 2**self.request.retries) from error


@celery_app.task
def ingest_document(tenant_id: str, document_id: str) -> None:
    """Split, embed and store a knowledge-base document."""
    # TODO(CP6)


@celery_app.task
def run_follow_ups() -> None:
    """Scheduled: send due follow-ups from each tenant's industry template."""
    # TODO(phase 2): register with celery beat.
