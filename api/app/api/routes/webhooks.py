"""WhatsApp Cloud API webhook.

GET  is Meta's one-time verification handshake.
POST receives messages. It must answer fast (Meta retries slow webhooks), so it only checks the
signature and queues the work; the agent graph runs in a Celery worker.
"""

import hashlib
import hmac

from fastapi import APIRouter, Header, HTTPException, Query, Request
from fastapi.responses import PlainTextResponse

from app.core.config import get_settings

router = APIRouter()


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


@router.post("/whatsapp")
async def receive_whatsapp(
    request: Request,
    x_hub_signature_256: str | None = Header(default=None),
) -> dict[str, str]:
    body = await request.body()
    if not _valid_signature(body, x_hub_signature_256):
        raise HTTPException(status_code=401, detail="Bad signature")

    # TODO(phase 1): parse the payload, find the tenant by phone_number_id, store the message,
    # then queue it: workers.tasks.handle_inbound_message.delay(tenant_id, message_id)
    return {"status": "queued"}
