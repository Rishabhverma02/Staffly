"""WhatsApp (CP9): messages in through the webhook, replies out through the outbox."""

import hashlib
import hmac
import json
from datetime import UTC, datetime, timedelta

import httpx
import pytest
from sqlalchemy import select

from app.channels import whatsapp as wa
from app.core.config import get_settings
from app.core.tenancy import TenantScope
from app.db.models import Conversation, Lead, Message
from app.services import whatsapp
from app.services.conversations import add_message
from app.workers.tasks import process_inbound
from tests.fakes import TEST_REPLY

NUMBER = "106540352242922"  # the business's Phone number ID at Meta
CUSTOMER = "919876543210"


def payload(*messages: dict, statuses: list[dict] | None = None, number: str = NUMBER) -> dict:
    value: dict = {
        "messaging_product": "whatsapp",
        "metadata": {"display_phone_number": "15550000000", "phone_number_id": number},
        "contacts": [{"profile": {"name": "Rohan Mehta"}, "wa_id": CUSTOMER}],
        "messages": list(messages),
    }
    if statuses:
        value["statuses"] = statuses
    return {
        "object": "whatsapp_business_account",
        "entry": [{"id": "1", "changes": [{"field": "messages", "value": value}]}],
    }


def text(body: str, wamid: str = "wamid.IN1") -> dict:
    return {"from": CUSTOMER, "id": wamid, "timestamp": "1765280000", "type": "text", "text": {"body": body}}


@pytest.fixture
async def business(tenant, db_session):
    tenant.whatsapp_phone_number_id = NUMBER
    await db_session.flush()
    return tenant


@pytest.fixture
def token(monkeypatch):
    monkeypatch.setattr(get_settings(), "whatsapp_access_token", "test-token")


@pytest.fixture
def outgoing(monkeypatch):
    """What would be sent to WhatsApp: (number id, to, text). Answers with a wamid."""
    sent: list[tuple[str, str, str]] = []

    async def send_text(number, to, body):
        sent.append((number, to, body))
        return f"wamid.OUT{len(sent)}"

    monkeypatch.setattr(wa, "send_text", send_text)
    return sent


# ---- Reading Meta's payloads -------------------------------------------------------------------


def test_text_buttons_media_and_locations_become_text_for_the_agents():
    messages, _ = wa.parse_webhook(
        payload(
            text("Hi, 2BHK chahiye"),
            {
                "from": CUSTOMER,
                "id": "w2",
                "type": "interactive",
                "interactive": {"button_reply": {"title": "Yes"}},
            },
            {"from": CUSTOMER, "id": "w3", "type": "image", "image": {"caption": "Ye wala?"}},
            {"from": CUSTOMER, "id": "w4", "type": "audio", "audio": {}},
            {"from": CUSTOMER, "id": "w5", "type": "location", "location": {"name": "Wakad"}},
            {"from": CUSTOMER, "id": "w6", "type": "reaction", "reaction": {"emoji": "👍"}},
        )
    )
    assert [m.text for m in messages] == [
        "Hi, 2BHK chahiye",
        "Yes",
        "(sent a photo) Ye wala?",
        "(sent a voice message)",
        "(shared a location: Wakad)",
    ]  # a reaction needs no answer
    assert messages[0] == wa.Inbound(NUMBER, CUSTOMER, "Rohan Mehta", "wamid.IN1", "Hi, 2BHK chahiye")


def test_delivery_updates_keep_the_reason_a_message_failed():
    _, statuses = wa.parse_webhook(
        payload(
            statuses=[
                {"id": "wamid.OUT1", "status": "read"},
                {
                    "id": "wamid.OUT2",
                    "status": "failed",
                    "errors": [
                        {"code": 131047, "title": "Re-engagement message", "error_data": {"details": "24h"}}
                    ],
                },
            ]
        )
    )
    assert statuses == [
        wa.Status(NUMBER, "wamid.OUT1", "read"),
        wa.Status(NUMBER, "wamid.OUT2", "failed", "Re-engagement message (131047): 24h"),
    ]


# ---- The webhook -------------------------------------------------------------------------------


async def test_meta_verifies_the_webhook(client):
    token = get_settings().whatsapp_verify_token
    ok = await client.get(
        "/webhooks/whatsapp",
        params={"hub.mode": "subscribe", "hub.verify_token": token, "hub.challenge": "42"},
    )
    assert (ok.status_code, ok.text) == (200, "42")
    bad = await client.get(
        "/webhooks/whatsapp", params={"hub.mode": "subscribe", "hub.verify_token": "x", "hub.challenge": "1"}
    )
    assert bad.status_code == 403


async def test_with_an_app_secret_only_signed_calls_are_accepted(client, business, monkeypatch):
    monkeypatch.setattr(get_settings(), "whatsapp_app_secret", "shh")
    body = json.dumps(payload(text("Hi"))).encode()
    unsigned = await client.post("/webhooks/whatsapp", content=body)
    assert unsigned.status_code == 401
    signature = "sha256=" + hmac.new(b"shh", body, hashlib.sha256).hexdigest()
    signed = await client.post("/webhooks/whatsapp", content=body, headers={"X-Hub-Signature-256": signature})
    assert signed.status_code == 200


async def test_a_first_message_makes_a_lead_and_a_chat_and_goes_to_the_agents(
    client, business, db_session, queued
):
    response = await client.post("/webhooks/whatsapp", json=payload(text("Hi, 2BHK chahiye Pune mein")))
    assert response.status_code == 200

    lead = await db_session.scalar(select(Lead).where(Lead.tenant_id == business.id))
    assert (lead.name, lead.phone, lead.source, lead.is_test) == (
        "Rohan Mehta",
        "+919876543210",
        "whatsapp",
        False,
    )
    convo = await db_session.scalar(select(Conversation).where(Conversation.lead_id == lead.id))
    assert (convo.channel, convo.status, convo.language) == ("whatsapp", "ai_handling", "hinglish")
    message = await db_session.scalar(select(Message).where(Message.conversation_id == convo.id))
    assert (message.role, message.text, message.external_id) == (
        "customer",
        "Hi, 2BHK chahiye Pune mein",
        "wamid.IN1",
    )
    assert queued["agents"] == [str(message.id)]


async def test_a_repeated_delivery_is_stored_once_and_answered_once(client, business, db_session, queued):
    await client.post("/webhooks/whatsapp", json=payload(text("Hi")))
    await client.post("/webhooks/whatsapp", json=payload(text("Hi")))  # Meta retried: not answered yet
    assert len(queued["agents"]) == 2 and len(set(queued["agents"])) == 1  # the same message, queued again
    assert len((await db_session.scalars(select(Message))).all()) == 1

    await process_inbound(db_session, str(business.id), queued["agents"][0])  # the worker answered it
    await client.post("/webhooks/whatsapp", json=payload(text("Hi")))
    assert len(queued["agents"]) == 2  # answered: not again


async def test_the_next_message_joins_the_same_chat_unless_it_was_closed(client, business, db_session):
    await client.post("/webhooks/whatsapp", json=payload(text("Hi", "w1")))
    await client.post("/webhooks/whatsapp", json=payload(text("Budget 60 lakh", "w2")))
    chats = (await db_session.scalars(select(Conversation))).all()
    assert len(chats) == 1
    chats[0].status = "closed"
    await client.post("/webhooks/whatsapp", json=payload(text("Hello again", "w3")))
    assert len((await db_session.scalars(select(Conversation))).all()) == 2


async def test_messages_to_a_number_no_business_uses_are_ignored(client, business, db_session, queued):
    response = await client.post("/webhooks/whatsapp", json=payload(text("Hi"), number="999"))
    assert response.status_code == 200
    assert (await db_session.scalars(select(Message))).all() == [] and queued["agents"] == []


# ---- Replies out ---------------------------------------------------------------------------------


async def test_the_ais_reply_is_sent_after_it_is_saved(client, business, db_session, queued, token, outgoing):
    await client.post("/webhooks/whatsapp", json=payload(text("Hi")))
    await process_inbound(db_session, str(business.id), queued["agents"][0])

    reply = await db_session.scalar(select(Message).where(Message.role == "agent"))
    assert (reply.text, reply.delivery_status) == (TEST_REPLY, "pending")
    assert queued["send"] == [str(reply.id)]  # queued once the run was committed

    await whatsapp.send_message(db_session, str(business.id), str(reply.id))
    assert outgoing == [(NUMBER, "+919876543210", TEST_REPLY)]
    assert (reply.delivery_status, reply.external_id) == ("sent", "wamid.OUT1")
    await whatsapp.send_message(db_session, str(business.id), str(reply.id))  # a task run twice
    assert len(outgoing) == 1


async def test_team_replies_go_out_too_but_test_chats_and_unconnected_businesses_dont(
    client, business, headers, db_session, queued
):
    await client.post("/webhooks/whatsapp", json=payload(text("Hi")))
    convo = await db_session.scalar(select(Conversation))
    sent = await client.post(
        f"/v1/conversations/{convo.id}/messages", headers=headers, json={"text": "Namaste!"}
    )
    assert sent.json()["deliveryStatus"] == "pending" and queued["send"] == [sent.json()["id"]]

    test_chat = (await client.post("/v1/test-chat", headers=headers)).json()
    await client.post(f"/v1/test-chat/{test_chat['id']}/messages", headers=headers, json={"text": "Hi"})
    business.whatsapp_phone_number_id = None
    scope = TenantScope(db_session, business)
    await add_message(scope, convo, role="human", text="Only in the dashboard")
    await db_session.commit()
    assert len(queued["send"]) == 1  # neither the test chat's reply nor this one


async def test_after_24_hours_a_reply_isnt_sent_and_says_why(business, db_session, token, outgoing):
    scope = TenantScope(db_session, business)
    lead = scope.add(Lead(name="Old", phone="+919800000001", source="whatsapp"))
    await db_session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await db_session.flush()
    old = await add_message(scope, convo, role="customer", text="Hi")
    old.created_at = datetime.now(UTC) - timedelta(hours=25)
    reply = await add_message(scope, convo, role="human", text="Sorry for the delay!")
    await db_session.commit()

    await whatsapp.send_message(db_session, str(business.id), str(reply.id))
    assert outgoing == []
    assert (reply.delivery_status, reply.delivery_error) == ("failed", whatsapp.OUTSIDE_WINDOW)


async def test_without_an_access_token_nothing_is_sent(business, db_session, outgoing, monkeypatch):
    monkeypatch.setattr(get_settings(), "whatsapp_access_token", "")
    scope = TenantScope(db_session, business)
    lead = scope.add(Lead(name="A", phone="+919800000002", source="whatsapp"))
    await db_session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await db_session.flush()
    await add_message(scope, convo, role="customer", text="Hi")
    reply = await add_message(scope, convo, role="agent", text="Hello")
    await whatsapp.send_message(db_session, str(business.id), str(reply.id))
    assert outgoing == [] and reply.delivery_error == whatsapp.NOT_CONNECTED


async def test_meta_refusing_fails_the_message_and_a_hiccup_is_retried(
    business, db_session, token, monkeypatch
):
    scope = TenantScope(db_session, business)
    lead = scope.add(Lead(name="A", phone="+919800000003", source="whatsapp"))
    await db_session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await db_session.flush()
    await add_message(scope, convo, role="customer", text="Hi")
    reply = await add_message(scope, convo, role="agent", text="Hello")

    async def refuse(*_):
        raise wa.WhatsAppError("Recipient phone number not in allowed list (131030)")

    monkeypatch.setattr(wa, "send_text", refuse)
    await whatsapp.send_message(db_session, str(business.id), str(reply.id))
    assert reply.delivery_error == "Not sent: Recipient phone number not in allowed list (131030)"

    reply.delivery_status = "pending"

    async def hiccup(*_):
        raise wa.WhatsAppError("Couldn't reach WhatsApp", retryable=True)

    monkeypatch.setattr(wa, "send_text", hiccup)
    with pytest.raises(wa.WhatsAppError):
        await whatsapp.send_message(db_session, str(business.id), str(reply.id))
    assert reply.delivery_status == "pending"  # the task tries again
    await whatsapp.give_up(db_session, str(business.id), str(reply.id), "Couldn't reach WhatsApp")
    assert reply.delivery_error == "Not sent: Couldn't reach WhatsApp"


async def test_send_text_calls_the_cloud_api(monkeypatch, token):
    seen: list[httpx.Request] = []

    def answer(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        if json.loads(request.content)["text"]["body"] == "boom":
            return httpx.Response(500, json={"error": {"message": "Service unavailable", "code": 2}})
        if json.loads(request.content)["to"] == "910000000000":
            return httpx.Response(400, json={"error": {"message": "Invalid parameter", "code": 100}})
        return httpx.Response(200, json={"messages": [{"id": "wamid.SENT"}]})

    real = httpx.AsyncClient
    monkeypatch.setattr(
        wa.httpx, "AsyncClient", lambda **kw: real(transport=httpx.MockTransport(answer), **kw)
    )

    assert await wa.send_text(NUMBER, "+919876543210", "Namaste") == "wamid.SENT"
    request = seen[0]
    assert (
        str(request.url)
        == f"https://graph.facebook.com/{get_settings().whatsapp_api_version}/{NUMBER}/messages"
    )
    assert request.headers["Authorization"] == "Bearer test-token"
    assert json.loads(request.content) == {
        "messaging_product": "whatsapp",
        "recipient_type": "individual",
        "to": "919876543210",
        "type": "text",
        "text": {"body": "Namaste", "preview_url": False},
    }
    with pytest.raises(wa.WhatsAppError) as refused:
        await wa.send_text(NUMBER, "+910000000000", "Hi")
    assert (refused.value.message, refused.value.retryable) == ("Invalid parameter (100)", False)
    with pytest.raises(wa.WhatsAppError) as down:
        await wa.send_text(NUMBER, "+919876543210", "boom")
    assert down.value.retryable


async def test_delivery_updates_move_forward_only(client, business, db_session, token, outgoing):
    scope = TenantScope(db_session, business)
    lead = scope.add(Lead(name="A", phone="+919800000004", source="whatsapp"))
    await db_session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await db_session.flush()
    await add_message(scope, convo, role="customer", text="Hi")
    reply = await add_message(scope, convo, role="agent", text="Hello")
    await whatsapp.send_message(db_session, str(business.id), str(reply.id))

    async def update(status, **extra):
        await client.post(
            "/webhooks/whatsapp",
            json=payload(statuses=[{"id": reply.external_id, "status": status, **extra}]),
        )

    await update("delivered")
    await update("read")
    await update("delivered")  # late
    assert reply.delivery_status == "read"
    detail = (
        await client.get(f"/v1/conversations/{convo.id}", headers={"X-Tenant-ID": str(business.id)})
    ).json()
    assert detail["messages"][-1]["deliveryStatus"] == "read"


# ---- Settings ------------------------------------------------------------------------------------


async def test_the_business_sets_its_whatsapp_number(client, headers, other_tenant, db_session, token):
    before = (await client.get("/v1/tenant/whatsapp", headers=headers)).json()
    assert before == {
        "phoneNumberId": None,
        "accessTokenSet": True,
        "appSecretSet": bool(get_settings().whatsapp_app_secret),
        "connected": False,
        "webhookPath": "/webhooks/whatsapp",
    }
    saved = (await client.put("/v1/tenant/whatsapp", headers=headers, json={"phoneNumberId": NUMBER})).json()
    assert (saved["phoneNumberId"], saved["connected"]) == (NUMBER, True)

    theirs = {"X-Tenant-ID": str(other_tenant.id)}
    taken = await client.put("/v1/tenant/whatsapp", headers=theirs, json={"phoneNumberId": NUMBER})
    assert taken.status_code == 409
    bad = await client.put("/v1/tenant/whatsapp", headers=headers, json={"phoneNumberId": "+91 abc"})
    assert bad.status_code == 422
    off = (await client.put("/v1/tenant/whatsapp", headers=headers, json={"phoneNumberId": None})).json()
    assert off["connected"] is False
