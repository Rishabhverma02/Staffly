from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest

from app.core.tenancy import TenantScope
from app.db.models import Conversation, Lead, Message
from app.services.conversations import add_message


@pytest.fixture
async def lead(db_session, tenant):
    lead = Lead(tenant_id=tenant.id, name="Rohan Mehta", phone="+919876543210", source="s")
    db_session.add(lead)
    await db_session.flush()
    return lead


async def start(client, headers, lead, channel="whatsapp"):
    r = await client.post(
        "/v1/conversations", json={"leadId": str(lead.id), "channel": channel}, headers=headers
    )
    assert r.status_code == 201, r.text
    return r.json()


# ---- create & read ---------------------------------------------------------------------------------


async def test_start_conversation(client, headers, lead):
    body = await start(client, headers, lead)
    assert body["status"] == "ai_handling"
    assert body["channel"] == "whatsapp"
    assert body["lead"] == {"id": str(lead.id), "name": "Rohan Mehta", "phone": "+919876543210"}
    assert body["messages"] == []
    assert body["lastMessage"] is None


async def test_start_conversation_for_missing_lead_is_404(client, headers):
    r = await client.post(
        "/v1/conversations", json={"leadId": str(uuid4()), "channel": "web"}, headers=headers
    )
    assert r.status_code == 404


async def test_start_conversation_rejects_unknown_channel(client, headers, lead):
    r = await client.post(
        "/v1/conversations", json={"leadId": str(lead.id), "channel": "fax"}, headers=headers
    )
    assert r.status_code == 422


async def test_detail_shows_messages_oldest_first(client, headers, db_session, tenant, lead):
    convo_id = (await start(client, headers, lead))["id"]
    scope = TenantScope(db_session, tenant)
    convo = await scope.get(Conversation, convo_id)
    await add_message(scope, convo, role="customer", text="Hi, 3BHK price?")
    await add_message(scope, convo, role="agent", agent="support", text="₹92L onwards.")

    body = (await client.get(f"/v1/conversations/{convo_id}", headers=headers)).json()
    assert [(m["role"], m["text"]) for m in body["messages"]] == [
        ("customer", "Hi, 3BHK price?"),
        ("agent", "₹92L onwards."),
    ]
    assert body["messages"][1]["agent"] == "support"
    assert body["lastMessage"]["text"] == "₹92L onwards."


async def test_get_missing_conversation_is_404(client, headers):
    assert (await client.get(f"/v1/conversations/{uuid4()}", headers=headers)).status_code == 404


# ---- inbox list ------------------------------------------------------------------------------------


async def test_inbox_lists_latest_activity_first_with_last_message(client, headers, db_session, tenant):
    scope = TenantScope(db_session, tenant)
    older, newer = (
        Lead(tenant_id=tenant.id, name=n, phone=p, source="s")
        for n, p in [("Older", "+919000000001"), ("Newer", "+919000000002")]
    )
    db_session.add_all([older, newer])
    await db_session.flush()
    c_old = scope.add(Conversation(lead_id=older.id, channel="email"))
    c_new = scope.add(Conversation(lead_id=newer.id, channel="whatsapp", status="needs_human"))
    await db_session.flush()
    await add_message(scope, c_old, role="customer", text="old message")
    await add_message(scope, c_new, role="customer", text="first")
    await add_message(scope, c_new, role="customer", text="latest")

    page = (await client.get("/v1/conversations", headers=headers)).json()
    assert page["total"] == 2
    assert [c["lead"]["name"] for c in page["items"]] == ["Newer", "Older"]
    assert page["items"][0]["lastMessage"]["text"] == "latest"

    r = await client.get("/v1/conversations", params={"status": "needs_human"}, headers=headers)
    assert [c["lead"]["name"] for c in r.json()["items"]] == ["Newer"]
    r = await client.get("/v1/conversations", params={"channel": "email"}, headers=headers)
    assert [c["lead"]["name"] for c in r.json()["items"]] == ["Older"]
    r = await client.get("/v1/conversations", params={"leadId": str(older.id)}, headers=headers)
    assert r.json()["total"] == 1


async def test_inbox_rejects_unknown_status(client, headers):
    r = await client.get("/v1/conversations", params={"status": "sleeping"}, headers=headers)
    assert r.status_code == 422


# ---- update & human reply --------------------------------------------------------------------------


async def test_update_status_and_language(client, headers, lead):
    convo = await start(client, headers, lead)
    r = await client.patch(
        f"/v1/conversations/{convo['id']}", json={"status": "closed", "language": "hinglish"}, headers=headers
    )
    assert r.status_code == 200
    assert (r.json()["status"], r.json()["language"]) == ("closed", "hinglish")


async def test_human_reply_pauses_the_ai(client, headers, lead):
    convo = await start(client, headers, lead)
    r = await client.post(
        f"/v1/conversations/{convo['id']}/messages",
        json={"text": "  Anil here, calling you now.  "},
        headers=headers,
    )
    assert r.status_code == 201
    assert r.json()["role"] == "human"
    assert r.json()["text"] == "Anil here, calling you now."  # trimmed

    detail = (await client.get(f"/v1/conversations/{convo['id']}", headers=headers)).json()
    assert detail["status"] == "human_handling"


async def test_human_reply_keeps_a_closed_conversation_closed(client, headers, lead):
    convo = await start(client, headers, lead)
    await client.patch(f"/v1/conversations/{convo['id']}", json={"status": "closed"}, headers=headers)
    await client.post(f"/v1/conversations/{convo['id']}/messages", json={"text": "Thanks!"}, headers=headers)
    detail = (await client.get(f"/v1/conversations/{convo['id']}", headers=headers)).json()
    assert detail["status"] == "closed"


async def test_empty_or_huge_reply_is_rejected(client, headers, lead):
    convo = await start(client, headers, lead)
    url = f"/v1/conversations/{convo['id']}/messages"
    assert (await client.post(url, json={"text": "   "}, headers=headers)).status_code == 422
    assert (await client.post(url, json={"text": "x" * 4097}, headers=headers)).status_code == 422


# ---- first-reply time (speed-to-lead, the headline metric) -----------------------------------------


async def test_first_reply_time_is_recorded_once(db_session, tenant, lead):
    scope = TenantScope(db_session, tenant)
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await db_session.flush()
    customer_at = datetime.now(UTC) - timedelta(seconds=42)
    scope.add(Message(conversation_id=convo.id, role="customer", text="hi", created_at=customer_at))
    await db_session.flush()

    await add_message(scope, convo, role="agent", agent="sales", text="Hello!")
    assert lead.first_reply_seconds in (42, 43)

    await add_message(scope, convo, role="agent", agent="sales", text="Second reply")
    assert lead.first_reply_seconds in (42, 43)  # unchanged


async def test_reply_without_a_customer_message_sets_nothing(db_session, tenant, lead):
    scope = TenantScope(db_session, tenant)
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await db_session.flush()
    await add_message(scope, convo, role="human", text="Outbound hello")
    assert lead.first_reply_seconds is None


async def test_messages_keep_their_order_even_if_the_clock_stands_still(
    db_session, tenant, lead, monkeypatch
):
    frozen = datetime(2026, 12, 7, 10, 0, tzinfo=UTC)

    class FrozenClock(datetime):
        @classmethod
        def now(cls, tz=None):
            return frozen

    monkeypatch.setattr("app.services.conversations.datetime", FrozenClock)
    scope = TenantScope(db_session, tenant)
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await db_session.flush()
    sent = [await add_message(scope, convo, role="customer", text=str(i)) for i in range(3)]
    assert sent[0].created_at < sent[1].created_at < sent[2].created_at


# ---- isolation -------------------------------------------------------------------------------------


async def test_another_business_conversation_is_invisible(client, headers, db_session, other_tenant):
    their_lead = Lead(tenant_id=other_tenant.id, name="Theirs", phone="+919222222222", source="s")
    db_session.add(their_lead)
    await db_session.flush()
    theirs = Conversation(tenant_id=other_tenant.id, lead_id=their_lead.id, channel="whatsapp")
    db_session.add(theirs)
    await db_session.flush()
    url = f"/v1/conversations/{theirs.id}"

    assert (await client.get("/v1/conversations", headers=headers)).json()["total"] == 0
    assert (await client.get(url, headers=headers)).status_code == 404
    assert (await client.patch(url, json={"status": "closed"}, headers=headers)).status_code == 404
    assert (await client.post(f"{url}/messages", json={"text": "hi"}, headers=headers)).status_code == 404
    r = await client.post(
        "/v1/conversations", json={"leadId": str(their_lead.id), "channel": "web"}, headers=headers
    )
    assert r.status_code == 404

    await db_session.refresh(theirs)
    assert theirs.status == "ai_handling"


async def test_conversation_endpoints_need_a_business(client):
    assert (await client.get("/v1/conversations")).status_code == 401
    assert (await client.get(f"/v1/conversations/{uuid4()}")).status_code == 401
