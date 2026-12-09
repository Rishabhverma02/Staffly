"""Approvals: questions only the team can answer, and what the team does with them (CP8).

The AI replies at once that the team will get back to them; the question waits for the team, who answer
it, take over the chat, or dismiss it. Whatever the team writes, the AI builds on.
"""

from datetime import UTC, datetime

import pytest
from sqlalchemy import select

from app.agents import runner
from app.agents.prompts import AgentReply, RouteDecision
from app.core.tenancy import TenantScope
from app.db.models import Approval, Conversation, Lead, Message
from app.services import approvals, bookings
from app.services.conversations import reply_as_human
from app.services.pipeline import handle_customer_message
from tests.fakes import TEST_REPLY, FakeLLM, fake_models

NOW = datetime(2026, 12, 8, 4, 30, tzinfo=UTC)  # Tue 8 Dec 2026, 10:00 in India
CHECKING = "Main team se check karke aapko best offer batati hoon."
TEN_PERCENT = "Ji, hum pehle 10 buyers ko 10% off de rahe hain."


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
        select(Message)
        .where(Message.conversation_id == convo.id, Message.role.in_(("agent", "human")))
        .order_by(Message.created_at)
    )
    return [(m.role, m.text) for m in rows]


# ---- Which messages ask the team ---------------------------------------------------------------


async def test_a_discount_request_is_answered_now_and_asks_the_team(scope, convo, client, headers):
    result = await handle_customer_message(scope, convo, "Discount please")  # the stand-in model replies

    assert result.reply.text == TEST_REPLY  # the customer isn't kept waiting
    assert await sent(scope, convo) == [("agent", TEST_REPLY)]
    assert convo.status == "ai_handling"  # the AI keeps the chat
    queue = (await client.get("/v1/approvals", headers=headers)).json()
    assert len(queue) == 1
    item = queue[0]
    assert (item["kind"], item["risk"], item["status"]) == ("discount", "high", "pending")
    assert item["summary"] == "Asked for a discount or an offer"
    assert (item["question"], item["draft"], item["leadName"]) == (
        "Discount please",
        TEST_REPLY,
        "Rohan Mehta",
    )
    assert [m["text"] for m in item["context"]] == ["Discount please", TEST_REPLY]
    assert (await client.get("/v1/approvals/count", headers=headers)).json() == {"pending": 1}


async def test_a_question_the_documents_dont_answer_asks_the_team(scope, convo, monkeypatch):
    use(monkeypatch, AgentReply(reply="Main team se pooch ke batati hoon.", ask_team="question"))
    result = await handle_customer_message(scope, convo, "Society mein pet allowed hai?")
    assert (result.approval.kind, result.approval.risk) == ("question", "low")
    assert result.approval.summary == "Asked something your documents don't answer"


async def test_ordinary_messages_dont(scope, convo):
    result = await handle_customer_message(scope, convo, "Hi")
    assert result.approval is None and result.reply.text == TEST_REPLY


async def test_asking_again_updates_the_one_open_question(scope, convo, monkeypatch):
    use(
        monkeypatch,
        AgentReply(reply=CHECKING, ask_team="discount"),
        AgentReply(reply="Ji, team se pooch rahi hoon, thodi der mein batati hoon.", ask_team="question"),
    )
    first = (await handle_customer_message(scope, convo, "Kuch discount milega?")).approval
    again = (await handle_customer_message(scope, convo, "?")).approval
    assert again.id == first.id
    assert again.question == "Kuch discount milega?"  # "?" is a nudge, not a new question
    assert again.kind == "discount"  # the bigger question stays
    assert await approvals.count_pending(scope) == 1


async def test_a_chat_handed_to_a_person_needs_no_question(scope, convo, monkeypatch):
    use(
        monkeypatch,
        AgentReply(reply="Sorry! Team aapse baat karegi.", ask_team="complaint", handoff_reason="Angry"),
    )
    result = await handle_customer_message(scope, convo, "Bahut kharab service hai")
    assert result.approval is None and convo.status == "needs_human"  # it's in Needs a person already


async def test_the_reply_review_setting_is_gone(client, headers):
    assert (await client.get("/v1/tenant/reply-review", headers=headers)).status_code in (404, 405)


# ---- What the team does ------------------------------------------------------------------------


async def test_the_teams_answer_goes_to_the_customer_and_the_ai_builds_on_it(
    scope, convo, client, headers, monkeypatch
):
    main = use(
        monkeypatch,
        AgentReply(reply=CHECKING, ask_team="discount"),
        AgentReply(reply="Wah! Toh chaliye site visit plan karte hain."),
        intent="negotiate",
    )
    held = (await handle_customer_message(scope, convo, "Kuch discount milega?")).approval

    body = (
        await client.post(f"/v1/approvals/{held.id}/answer", headers=headers, json={"text": TEN_PERCENT})
    ).json()

    assert (body["status"], body["decision"], body["finalText"]) == ("approved", "answered", TEN_PERCENT)
    assert await sent(scope, convo) == [("agent", CHECKING), ("human", TEN_PERCENT)]
    assert convo.status == "ai_handling"  # the AI carries on

    # The customer is happy with the offer: the AI knows what the team said, and doesn't ask them again
    follow_up = await handle_customer_message(scope, convo, "Whoa! Then I am in")
    assert follow_up.approval is None and follow_up.reply is not None
    prompt = main.system_prompt
    assert f'- "{TEN_PERCENT}"' in prompt and "decided by the team" in prompt
    assert await approvals.count_pending(scope) == 0

    again = await client.post(f"/v1/approvals/{held.id}/answer", headers=headers, json={"text": "x"})
    assert again.status_code == 409  # dealt with once
    decided = (await client.get("/v1/approvals?shown=decided", headers=headers)).json()
    assert [(d["question"], d["finalText"]) for d in decided] == [("Kuch discount milega?", TEN_PERCENT)]


async def test_an_empty_answer_is_refused(scope, convo, client, headers):
    held = (await handle_customer_message(scope, convo, "Discount please")).approval
    blank = await client.post(f"/v1/approvals/{held.id}/answer", headers=headers, json={"text": "   "})
    assert blank.status_code == 422
    assert (await scope.session.get(Approval, held.id)).status == "pending"


async def test_taking_over_hands_the_chat_to_a_person(scope, convo, client, headers):
    held = (await handle_customer_message(scope, convo, "Discount please")).approval
    body = (await client.post(f"/v1/approvals/{held.id}/take-over", headers=headers)).json()
    assert (body["status"], body["decision"]) == ("rejected", "taken_over")
    assert convo.status == "needs_human"  # the AI pauses
    assert await sent(scope, convo) == [("agent", TEST_REPLY)]  # nothing more sent


async def test_a_question_can_be_dismissed(scope, convo, client, headers):
    held = (await handle_customer_message(scope, convo, "Discount please")).approval
    body = (await client.post(f"/v1/approvals/{held.id}/dismiss", headers=headers)).json()
    assert (body["status"], body["decision"]) == ("rejected", "dismissed")
    assert convo.status == "ai_handling"
    assert (await client.get("/v1/approvals/count", headers=headers)).json() == {"pending": 0}


async def test_a_reply_from_the_chat_answers_the_question(scope, convo):
    held = (await handle_customer_message(scope, convo, "Discount please")).approval
    await reply_as_human(scope, convo.id, TEN_PERCENT)
    assert (held.status, held.decision, held.final_text) == ("approved", "answered", TEN_PERCENT)


async def test_other_businesses_questions_stay_invisible(scope, convo, client, other_tenant):
    held = (await handle_customer_message(scope, convo, "Discount please")).approval
    theirs = {"X-Tenant-ID": str(other_tenant.id)}
    assert (await client.get("/v1/approvals", headers=theirs)).json() == []
    response = await client.post(f"/v1/approvals/{held.id}/answer", headers=theirs, json={"text": "Hi"})
    assert response.status_code == 404


async def test_the_test_chat_shows_the_reply_and_the_question(client, headers):
    chat = (await client.post("/v1/test-chat", headers=headers)).json()
    body = (
        await client.post(
            f"/v1/test-chat/{chat['id']}/messages", headers=headers, json={"text": "Discount please"}
        )
    ).json()
    assert body["reply"]["text"] == TEST_REPLY
    assert body["approval"]["kind"] == "discount" and body["approval"]["isTest"] is True


async def test_newest_questions_come_first(scope, client, headers):
    for n in range(3):
        lead = scope.add(Lead(name=f"Buyer {n}", phone=f"+91980000010{n}", source="s"))
        await scope.session.flush()
        chat = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
        await scope.session.flush()
        await handle_customer_message(scope, chat, "Discount please")
    queue = (await client.get("/v1/approvals", headers=headers)).json()
    assert [a["leadName"] for a in queue] == ["Buyer 2", "Buyer 1", "Buyer 0"]
