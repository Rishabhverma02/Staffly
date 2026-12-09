"""Approvals: AI replies held for the team, and what the team does with them (CP8)."""

from datetime import UTC, datetime

import pytest
from sqlalchemy import select

from app.agents import runner
from app.agents.prompts import AgentReply, RouteDecision, VisitAction
from app.core.tenancy import TenantScope
from app.db.models import Approval, Booking, Conversation, Lead, Message
from app.services import bookings
from app.services.pipeline import handle_customer_message
from tests.fakes import TEST_REPLY, FakeLLM, fake_models

NOW = datetime(2026, 12, 8, 4, 30, tzinfo=UTC)  # Tue 8 Dec 2026, 10:00 in India


@pytest.fixture(autouse=True)
def fixed_clock(monkeypatch):
    monkeypatch.setattr(bookings, "now", lambda: NOW)


@pytest.fixture
def scope(db_session, tenant):
    return TenantScope(db_session, tenant)


@pytest.fixture
async def convo(scope):
    lead = scope.add(
        Lead(name="Rohan Mehta", phone="+919876543210", source="s", qualification={"purpose": "live"})
    )
    await scope.session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await scope.session.flush()
    return convo


def use(monkeypatch, *replies, intent="new_enquiry"):
    main = FakeLLM(*replies)
    fast = FakeLLM(*[RouteDecision(intent=intent) for _ in replies])
    monkeypatch.setattr(runner, "get_models", lambda: fake_models(fast=fast, main=main))
    return main


async def sent(scope, convo):
    rows = await scope.session.scalars(
        select(Message).where(Message.conversation_id == convo.id, Message.role.in_(("agent", "human")))
    )
    return [(m.role, m.text) for m in rows]


# ---- Which replies are held --------------------------------------------------------------------


async def test_a_discount_request_waits_for_the_team(scope, convo, client, headers):
    result = await handle_customer_message(scope, convo, "Discount please")  # the stand-in model replies

    assert result.reply is None and result.approval is not None
    assert await sent(scope, convo) == []  # nothing reaches the customer yet
    assert convo.status == "ai_handling"  # the AI stays on the chat: no handoff note
    assert result.run.status == "ok"

    queue = (await client.get("/v1/approvals", headers=headers)).json()
    assert len(queue) == 1
    item = queue[0]
    assert (item["kind"], item["risk"], item["status"]) == ("discount", "high", "pending")
    assert item["summary"] == "Asked for a discount or a better price"
    assert item["draft"] == TEST_REPLY and item["leadName"] == "Rohan Mehta"
    assert [m["text"] for m in item["context"]] == ["Discount please"]
    assert (await client.get("/v1/approvals/count", headers=headers)).json() == {"pending": 1}


async def test_a_reply_the_agent_flags_is_held(scope, convo, monkeypatch):
    use(monkeypatch, AgentReply(reply="Possession pakka March 2027 tak ho jayega", review="commitment"))
    result = await handle_customer_message(scope, convo, "Possession kab milega?")
    assert result.approval.kind == "commitment" and result.approval.risk == "medium"


async def test_ordinary_replies_are_sent_straight_away(scope, convo):
    result = await handle_customer_message(scope, convo, "Hi")
    assert result.approval is None and result.reply.text == TEST_REPLY


async def test_reviewing_every_reply_holds_them_all(scope, convo, tenant):
    tenant.reply_review = "all"
    result = await handle_customer_message(scope, convo, "Hi")
    assert result.reply is None
    assert (result.approval.kind, result.approval.risk) == ("every_reply", "low")


async def test_with_review_off_a_discount_request_goes_to_a_person(scope, convo, tenant):
    tenant.reply_review = "off"
    result = await handle_customer_message(scope, convo, "Discount please")
    assert result.approval is None and result.reply.text == TEST_REPLY
    assert convo.status == "needs_human"
    note = await scope.session.scalar(select(Message.text).where(Message.role == "system"))
    assert note.endswith("Discount request")


async def test_the_setting_can_be_read_and_changed(client, headers):
    assert (await client.get("/v1/tenant/reply-review", headers=headers)).json() == {
        "replyReview": "sensitive"
    }
    response = await client.put("/v1/tenant/reply-review", headers=headers, json={"replyReview": "all"})
    assert response.json() == {"replyReview": "all"}
    assert (await client.get("/v1/tenant/reply-review", headers=headers)).json() == {"replyReview": "all"}
    bad = await client.put("/v1/tenant/reply-review", headers=headers, json={"replyReview": "sometimes"})
    assert bad.status_code == 422


# ---- What the team does ------------------------------------------------------------------------


async def test_approving_sends_the_draft_as_written(scope, convo, client, headers):
    held = (await handle_customer_message(scope, convo, "Discount please")).approval

    response = await client.post(f"/v1/approvals/{held.id}/approve", headers=headers, json={})
    assert response.status_code == 200
    body = response.json()
    assert (body["status"], body["decision"], body["finalText"]) == ("approved", "sent", TEST_REPLY)
    assert await sent(scope, convo) == [("agent", TEST_REPLY)]
    reply = await scope.session.scalar(select(Message).where(Message.role == "agent"))
    assert reply.agent == "sales" and reply.trace_id == str(held.run_id)  # still linked to its trace

    again = await client.post(f"/v1/approvals/{held.id}/approve", headers=headers, json={})
    assert again.status_code == 409  # decided once
    assert (await client.get("/v1/approvals/count", headers=headers)).json() == {"pending": 0}


async def test_an_edited_reply_is_sent_and_the_correction_is_kept(scope, convo, client, headers):
    held = (await handle_customer_message(scope, convo, "Discount please")).approval
    edit = "Rohan ji, we can offer 1% off if you book this month."

    body = (
        await client.post(f"/v1/approvals/{held.id}/approve", headers=headers, json={"text": edit})
    ).json()

    assert (body["decision"], body["draft"], body["finalText"]) == ("edited", TEST_REPLY, edit)
    assert await sent(scope, convo) == [("human", edit)]  # the team's words
    decided = (await client.get("/v1/approvals?shown=decided", headers=headers)).json()
    assert [(d["draft"], d["finalText"]) for d in decided] == [(TEST_REPLY, edit)]  # the pair, for learning


async def test_a_rewrite_follows_the_teams_note_and_waits_again(scope, convo, client, headers, monkeypatch):
    first = AgentReply(reply="Main team se best offer check karke batati hoon.", review="discount")
    second = AgentReply(reply="Abhi 1% ka offer chal raha hai, is mahine booking par.", review="discount")
    main = use(monkeypatch, first, second, intent="negotiate")
    held = (await handle_customer_message(scope, convo, "Kuch discount milega?")).approval

    response = await client.post(
        f"/v1/approvals/{held.id}/rewrite", headers=headers, json={"note": "Offer 1% if they book this month"}
    )

    new = response.json()["approval"]
    assert new["status"] == "pending" and new["draft"] == second.reply
    prompt = main.system_prompt
    assert 'Their note: "Offer 1% if they book this month"' in prompt
    assert 'Your draft: "Main team se best offer check karke batati hoon."' in prompt
    old = await scope.session.get(Approval, held.id)
    assert (old.status, old.decision, old.note) == ("rejected", "rewrite", "Offer 1% if they book this month")
    assert await sent(scope, convo) == []
    assert len(main.calls) == 2


async def test_a_rewrite_is_held_even_when_the_new_draft_isnt_sensitive(scope, convo, monkeypatch, tenant):
    from app.services import approvals

    tenant.reply_review = "all"
    use(monkeypatch, AgentReply(reply="Hello!"), AgentReply(reply="Hello Rohan ji!"))
    held = (await handle_customer_message(scope, convo, "Hi")).approval
    tenant.reply_review = "off"  # even if review was switched off meanwhile, the team asked to see it
    new = await approvals.rewrite(scope, held.id, "Use his name")
    assert new is not None and new.kind == "every_reply" and new.status == "pending"


async def test_taking_over_sends_nothing_and_hands_the_chat_to_a_person(scope, convo, client, headers):
    held = (await handle_customer_message(scope, convo, "Discount please")).approval
    body = (await client.post(f"/v1/approvals/{held.id}/take-over", headers=headers)).json()
    assert (body["status"], body["decision"]) == ("rejected", "taken_over")
    assert convo.status == "needs_human"
    assert await sent(scope, convo) == []


async def test_a_new_message_replaces_a_waiting_draft(scope, convo):
    old = (await handle_customer_message(scope, convo, "Discount please")).approval
    new = (await handle_customer_message(scope, convo, "Discount de do, 2% bhi chalega")).approval
    assert (old.status, old.decision) == ("superseded", "superseded")
    assert new.status == "pending"


async def test_a_held_visit_is_booked_only_when_approved(scope, convo, client, headers, monkeypatch, tenant):
    tenant.reply_review = "all"
    visit = VisitAction(action="book", slot="2026-12-09 11:00")
    use(monkeypatch, AgentReply(reply="Done, kal 11 baje!", visit=visit), intent="book_visit")
    held = (await handle_customer_message(scope, convo, "Kal 11 baje theek hai")).approval
    assert await scope.session.scalar(select(Booking)) is None  # not before approval

    item = (await client.get("/v1/approvals", headers=headers)).json()[0]
    assert item["visit"] == "Book a visit Wed 9 Dec (tomorrow), 11:00 am"

    await client.post(f"/v1/approvals/{held.id}/approve", headers=headers, json={})
    booking = await scope.session.scalar(select(Booking))
    assert booking.booked_by == "ai" and booking.conversation_id == convo.id


async def test_if_the_slot_was_taken_meanwhile_nothing_is_sent(
    scope, convo, client, headers, monkeypatch, tenant
):
    tenant.reply_review = "all"
    visit = VisitAction(action="book", slot="2026-12-09 11:00")
    use(monkeypatch, AgentReply(reply="Done, kal 11 baje!", visit=visit), intent="book_visit")
    held = (await handle_customer_message(scope, convo, "Kal 11 baje theek hai")).approval
    other = scope.add(Lead(name="Someone else", phone="+919800000099", source="s"))
    await scope.session.flush()
    await bookings.book(scope, other, "2026-12-09 11:00", by="team")

    response = await client.post(f"/v1/approvals/{held.id}/approve", headers=headers, json={})
    assert response.status_code == 409
    assert "Couldn't book the visit" in response.json()["detail"]
    assert await sent(scope, convo) == []
    assert (await scope.session.get(Approval, held.id)).status == "pending"  # still the team's to decide


async def test_other_businesses_approvals_stay_invisible(scope, convo, client, other_tenant):
    held = (await handle_customer_message(scope, convo, "Discount please")).approval
    theirs = {"X-Tenant-ID": str(other_tenant.id)}
    assert (await client.get("/v1/approvals", headers=theirs)).json() == []
    response = await client.post(f"/v1/approvals/{held.id}/approve", headers=theirs, json={})
    assert response.status_code == 404


async def test_the_test_chat_shows_a_held_reply(client, headers):
    chat = (await client.post("/v1/test-chat", headers=headers)).json()
    body = (
        await client.post(
            f"/v1/test-chat/{chat['id']}/messages", headers=headers, json={"text": "Discount please"}
        )
    ).json()
    assert body["reply"] is None
    assert body["approval"]["kind"] == "discount" and body["approval"]["isTest"] is True
