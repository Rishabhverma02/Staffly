"""WhatsApp Cloud API: reading Meta's webhook payloads, and sending text messages.

Only the wire format lives here; what happens to a message is in services/whatsapp.py.
Payload reference: https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks/payload-examples
"""

from dataclasses import dataclass
from typing import Any

import httpx

from app.core.config import get_settings


@dataclass(frozen=True)
class Inbound:
    """A customer's message, as text the agents can read."""

    phone_number_id: str  # the business's number it was sent to
    wa_id: str  # the customer's WhatsApp number, digits only: "919876543210"
    name: str | None  # their WhatsApp profile name
    wamid: str  # WhatsApp's id for the message: deliveries are retried, so it's how duplicates are found
    text: str


@dataclass(frozen=True)
class Status:
    """What happened to a message we sent: sent, delivered, read or failed."""

    phone_number_id: str
    wamid: str
    status: str
    error: str | None = None


# What the agents read for messages that aren't text. They write the reply themselves.
_NOT_TEXT = {
    "image": "(sent a photo)",
    "video": "(sent a video)",
    "audio": "(sent a voice message)",
    "document": "(sent a document)",
    "sticker": "(sent a sticker)",
    "contacts": "(shared a contact)",
}
_IGNORED = {"reaction", "system", "ephemeral", "request_welcome"}  # nothing to answer


def parse_webhook(payload: dict[str, Any]) -> tuple[list[Inbound], list[Status]]:
    """The customers' messages and the delivery updates in one webhook call."""
    messages: list[Inbound] = []
    statuses: list[Status] = []
    for entry in payload.get("entry") or []:
        for change in entry.get("changes") or []:
            if change.get("field") != "messages":
                continue
            value = change.get("value") or {}
            number = str((value.get("metadata") or {}).get("phone_number_id") or "")
            if not number:
                continue
            names = {
                c.get("wa_id"): ((c.get("profile") or {}).get("name") or "").strip() or None
                for c in value.get("contacts") or []
            }
            for m in value.get("messages") or []:
                text = message_text(m)
                if text and m.get("id") and m.get("from"):
                    messages.append(Inbound(number, str(m["from"]), names.get(m["from"]), str(m["id"]), text))
            for s in value.get("statuses") or []:
                if s.get("id") and s.get("status"):
                    statuses.append(Status(number, str(s["id"]), str(s["status"]), _error(s.get("errors"))))
    return messages, statuses


def message_text(message: dict[str, Any]) -> str | None:
    """What the customer said, or a short description of what they sent; None for nothing to answer."""
    kind = message.get("type")
    if kind in _IGNORED:
        return None
    if kind == "text":
        return ((message.get("text") or {}).get("body") or "").strip() or None
    if kind == "button":  # a quick-reply button of a template
        return ((message.get("button") or {}).get("text") or "").strip() or None
    if kind == "interactive":
        reply = message.get("interactive") or {}
        chosen = reply.get("button_reply") or reply.get("list_reply") or {}
        return (chosen.get("title") or "").strip() or None
    if kind == "location":
        place = message.get("location") or {}
        where = ", ".join(p for p in (place.get("name"), place.get("address")) if p)
        return f"(shared a location{': ' + where if where else ''})"
    if kind in _NOT_TEXT:
        caption = ((message.get(kind) or {}).get("caption") or "").strip()
        return f"{_NOT_TEXT[kind]} {caption}".strip() if caption else _NOT_TEXT[kind]
    return "(sent a message WhatsApp can't show here)"


def _error(errors: list[dict] | None) -> str | None:
    if not errors:
        return None
    e = errors[0]
    details = (e.get("error_data") or {}).get("details")
    reason = f"{e.get('title') or e.get('message') or 'Failed'} ({e.get('code')})"
    return f"{reason}: {details}" if details else reason


class WhatsAppError(Exception):
    """Sending failed. `retryable`: worth trying again (network, rate limit, Meta's side)."""

    def __init__(self, message: str, *, retryable: bool = False):
        super().__init__(message)
        self.message = message
        self.retryable = retryable


async def send_text(phone_number_id: str, to: str, text: str) -> str:
    """Send a text message from the business's number; returns WhatsApp's id for it (wamid)."""
    settings = get_settings()
    base = f"{settings.whatsapp_api_url.rstrip('/')}/{settings.whatsapp_api_version}"
    url = f"{base}/{phone_number_id}/messages"
    body = {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": to.lstrip("+"),
        "type": "text",
        "text": {"body": text, "preview_url": False},
    }
    try:
        async with httpx.AsyncClient(timeout=15) as http:
            response = await http.post(
                url, json=body, headers={"Authorization": f"Bearer {settings.whatsapp_access_token}"}
            )
    except httpx.HTTPError as error:
        raise WhatsAppError(f"Couldn't reach WhatsApp: {error.__class__.__name__}", retryable=True) from error
    data = _json(response)
    if response.is_success and (sent := data.get("messages")):
        return str(sent[0]["id"])
    error = data.get("error") or {}
    reason = error.get("message") or f"WhatsApp answered {response.status_code}"
    if code := error.get("code"):
        reason += f" ({code})"
    raise WhatsAppError(reason, retryable=response.status_code == 429 or response.status_code >= 500)


def _json(response: httpx.Response) -> dict[str, Any]:
    try:
        data = response.json()
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}
