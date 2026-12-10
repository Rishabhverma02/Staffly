"""The outbox: replies to send on WhatsApp once the database has saved them.

add_message() marks a reply `pending` and notes it on the session; after the commit, each one is
queued for the worker (tasks.send_whatsapp_message). Sending only after the commit means a reply is
never sent for a change that was rolled back, and the worker always finds the row.
"""

import logging

from sqlalchemy import event
from sqlalchemy.orm import Session

log = logging.getLogger(__name__)
_KEY = "whatsapp_outbox"


def add(session: Session, tenant_id: str, message_id: str) -> None:
    session.info.setdefault(_KEY, []).append((tenant_id, message_id))


def enqueue(tenant_id: str, message_id: str) -> None:
    """Queue one reply for sending. Tests replace this."""
    from app.workers.tasks import send_whatsapp_message

    send_whatsapp_message.delay(tenant_id, message_id)


@event.listens_for(Session, "after_commit")
def _send_after_commit(session: Session) -> None:
    for tenant_id, message_id in session.info.pop(_KEY, []):
        try:
            enqueue(tenant_id, message_id)
        except Exception:  # Redis is down: the reply stays pending, and the inbox shows it
            log.exception("Couldn't queue WhatsApp message %s", message_id)


@event.listens_for(Session, "after_rollback")
def _forget_after_rollback(session: Session) -> None:
    session.info.pop(_KEY, None)
