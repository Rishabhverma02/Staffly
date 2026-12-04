from app.workers.celery_app import celery_app


@celery_app.task(bind=True, max_retries=3, default_retry_delay=5)
def handle_inbound_message(self, tenant_id: str, message_id: str) -> None:
    """Run the agent graph for one stored inbound message, then send the reply."""
    # TODO(phase 1): load conversation + lead memory, run build_graph().invoke(...), save and send reply.


@celery_app.task
def ingest_document(tenant_id: str, document_id: str) -> None:
    """Split, embed and store a knowledge-base document."""
    # TODO(phase 1)


@celery_app.task
def run_follow_ups() -> None:
    """Scheduled: send due follow-ups from each tenant's industry template."""
    # TODO(phase 2): register with celery beat.
