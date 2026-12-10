"""WhatsApp Cloud API webhook.

GET  is Meta's one-time verification handshake.
POST receives messages and delivery updates. It must answer fast (Meta retries slow webhooks), so it
only checks the signature, stores the messages and queues them; the agents run in the Celery worker.
"""

import hashlib
import hmac
import json
import logging

from fastapi import APIRouter, Header, HTTPException, Query, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import PlainTextResponse

from app.channels.whatsapp import parse_webhook
from app.core.config import get_settings
from app.db.session import SessionDep
from app.services import whatsapp

router = APIRouter()
log = logging.getLogger(__name__)


@router.get("/whatsapp", response_class=PlainTextResponse)
async def verify_whatsapp(
    mode: str = Query(alias="hub.mode"),
    token: str = Query(alias="hub.verify_token"),
    challenge: str = Query(alias="hub.challenge"),
) -> str:
    if mode == "subscribe" and hmac.compare_digest(token, get_settings().whatsapp_verify_token):
        return challenge
    raise HTTPException(status_code=403, detail="Verification failed")


def _valid_signature(body: bytes, signature: str | None) -> bool:
    settings = get_settings()
    secret = settings.whatsapp_app_secret
    if not secret:
        # Only allowed locally, before a Meta app exists. Production refuses to start without it.
        return not settings.is_production
    if not signature or not signature.startswith("sha256="):
        return False
    expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature.removeprefix("sha256="))


def queue_for_agents(tenant_id: str, message_id: str) -> None:
    """Hand one stored message to the worker. Tests replace this."""
    from app.workers.tasks import handle_inbound_message

    handle_inbound_message.delay(tenant_id, message_id)


@router.post("/whatsapp")
async def receive_whatsapp(
    request: Request,
    session: SessionDep,
    x_hub_signature_256: str | None = Header(default=None),
) -> dict[str, str]:
    body = await request.body()
    if not _valid_signature(body, x_hub_signature_256):
        raise HTTPException(status_code=401, detail="Bad signature")
    try:
        payload = json.loads(body)
    except ValueError as error:
        raise HTTPException(status_code=400, detail="Not JSON") from error
    messages, statuses = parse_webhook(payload if isinstance(payload, dict) else {})
    queue = await whatsapp.receive(session, messages)
    await whatsapp.apply_statuses(session, statuses)
    await session.commit()  # stored before queueing: the worker must find the message
    for tenant_id, message_id in queue:
        try:
            await run_in_threadpool(queue_for_agents, tenant_id, message_id)
        except Exception as error:
            # Redis is down: Meta delivers again later, and the stored message is queued then
            log.exception("Couldn't queue WhatsApp message %s", message_id)
            raise HTTPException(status_code=503, detail="Queue unavailable") from error
    return {"status": "ok"}
