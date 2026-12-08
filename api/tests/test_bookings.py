"""Visits: booking by the AI in a chat, the team's changes, and the customer being told about them."""

from datetime import UTC, datetime
from zoneinfo import ZoneInfo

import pytest
from sqlalchemy import select

from app.agents.prompts import AgentReply, RouteDecision, VisitAction, WrittenMessage
from app.core.tenancy import TenantScope
from app.db.models import Booking, Conversation, Lead, Message
from app.services import bookings, projects, visit_notices
from app.services.errors import Conflict, Invalid
from tests.fakes import FakeLLM, fake_models

IST = ZoneInfo("Asia/Kolkata")

NOW = datetime(2026, 12, 8, 4, 30, tzinfo=UTC)  # Tue 8 Dec 2026, 10:00 in India


@pytest.fixture(autouse=True)
def fixed_clock(monkeypatch):
    monkeypatch.setattr(bookings, "now", lambda: NOW)


@pytest.fixture
def scope(db_session, tenant):
    return TenantScope(db_session, tenant)


async def lead_and_chat(scope, phone="+919800000021"):
    lead = scope.add(Lead(name="Rohan Mehta", phone=phone, source="s"))
    await scope.session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp", language="hinglish"))
    await scope.session.flush()
    return lead, convo


# ---- The service --------------------------------------------------------------------------------


async def test_the_ai_books_only_free_slots_inside_visit_hours(scope):
    lead, convo = await lead_and_chat(scope)
    booking = await bookings.book(scope, lead, "2026-12-09 11:00", by="ai", conversation_id=convo.id)
    assert (booking.status, booking.booked_by) == ("confirmed", "ai")
    assert booking.ends_at - booking.starts_at == bookings.timedelta(minutes=60)
    assert lead.stage == "visit_booked"

    other, _ = await lead_and_chat(scope, "+919800000022")
    with pytest.raises(Conflict, match="no longer free"):  # one visit per slot by default
        await bookings.book(scope, other, "2026-12-09 11:00", by="ai")
    with pytest.raises(Invalid, match="isn't one of the visit slots"):
        await bookings.book(scope, other, "2026-12-09 21:00", by="ai")
    with pytest.raises(Conflict):  # 11:00 today is less than two hours away
        await bookings.book(scope, other, "2026-12-08 11:00", by="ai")
    with pytest.raises(Invalid, match="already passed"):
        await bookings.book(scope, other, "2026-12-08 09:00", by="team")
    with pytest.raises(Invalid, match="YYYY-MM-DD"):
        await bookings.book(scope, other, "kal 11 baje", by="ai")


async def test_the_team_can_book_any_future_time(scope):
    lead, _ = await lead_and_chat(scope)
    lead.stage = "negotiation"
    booking = await bookings.book(scope, lead, "2026-12-09 20:30", by="team", note="Asked on call")
    assert booking.booked_by == "team" and booking.note == "Asked on call"
    assert lead.stage == "negotiation"  # a lead further along keeps its stage


async def test_free_slots_follow_the_business_hours_and_bookings(scope):
    lead, _ = await lead_and_chat(scope)
    await bookings.book(scope, lead, "2026-12-09 11:00", by="ai")
    view = await bookings.calendar_view(scope, lead.id)
    assert view["now"] == "Tue 8 Dec 2026, 10:00" and view["hours"] == "every day, 10:00–19:00"
    assert "2026-12-09 11:00" not in view["slotKeys"] and "2026-12-09 12:00" in view["slotKeys"]
    assert view["upcoming"] == {
        "slot": "2026-12-09 11:00",
        "label": "Wed 9 Dec (tomorrow), 11:00 am",
        "project": None,
    }
    # When a visit is being moved, its own slot doesn't block it.
    own = await bookings.upcoming_for_lead(scope, lead.id)
    hours, slots = await bookings.free(scope, exclude=own.id)
    assert "2026-12-09 11:00" in [bookings.slot_key(s, hours) for s in slots]


async def test_moving_and_cancelling_a_visit(scope):
    lead, _ = await lead_and_chat(scope)
    booking = await bookings.book(scope, lead, "2026-12-09 11:00", by="ai")
    await bookings.move(scope, booking, "2026-12-10 15:00", by="ai")
    assert (
        bookings.slot_key(booking.starts_at, bookings.visit_settings(scope.tenant).to_hours())
        == "2026-12-10 15:00"
    )
    await bookings.cancel(scope, booking)
    assert booking.status == "cancelled"
    assert await bookings.upcoming_for_lead(scope, lead.id) is None
    with pytest.raises(Invalid, match="Only a confirmed visit"):
        await bookings.move(scope, booking, "2026-12-11 15:00", by="team")


# ---- The API ------------------------------------------------------------------------------------


async def test_visit_hours_can_be_read_and_changed(client, headers):
    response = await client.get("/v1/tenant/visit-hours", headers=headers)
    assert response.json()["start"] == "10:00" and response.json()["slotMinutes"] == 60  # template default
    response = await client.patch(
        "/v1/tenant/visit-hours", headers=headers, json={"days": [5, 6], "start": "11:00", "visitsPerSlot": 2}
    )
    assert response.status_code == 200
    assert (response.json()["days"], response.json()["start"], response.json()["end"]) == (
        [5, 6],
        "11:00",
        "19:00",
    )
    slots = (await client.get("/v1/bookings/availability", headers=headers)).json()
    assert slots["hours"] == "Sat, Sun, 11:00–19:00"
    assert slots["slots"][0] == {"slot": "2026-12-12 11:00", "label": "Sat 12 Dec, 11:00 am"}
    bad = await client.patch(
        "/v1/tenant/visit-hours", headers=headers, json={"start": "18:30", "end": "19:00"}
    )
    assert bad.status_code == 422


async def test_the_team_adds_lists_moves_and_cancels_visits(client, headers, db_session, tenant):
    scope = TenantScope(db_session, tenant)
    lead, convo = await lead_and_chat(scope)
    created = await client.post(
        "/v1/bookings", headers=headers, json={"leadId": str(lead.id), "slot": "2026-12-09 11:00"}
    )
    assert created.status_code == 201
    visit = created.json()
    assert (visit["leadName"], visit["bookedBy"], visit["status"]) == ("Rohan Mehta", "team", "confirmed")

    listed = (await client.get("/v1/bookings", headers=headers)).json()
    assert [v["id"] for v in listed] == [visit["id"]]

    moved = await client.patch(
        f"/v1/bookings/{visit['id']}",
        headers=headers,
        json={"slot": "2026-12-10 16:00", "notifyCustomer": False},
    )
    assert moved.json()["startsAt"].startswith("2026-12-10T10:30")  # 16:00 in India
    done = await client.patch(f"/v1/bookings/{visit['id']}", headers=headers, json={"status": "done"})
    assert done.json()["status"] == "done"
    missing = await client.patch(
        "/v1/bookings/00000000-0000-4000-8000-000000000099", headers=headers, json={"status": "done"}
    )
    assert missing.status_code == 404


async def test_other_businesses_visits_stay_invisible(client, headers, db_session, other_tenant):
    scope = TenantScope(db_session, other_tenant)
    lead, _ = await lead_and_chat(scope)
    booking = await bookings.book(scope, lead, "2026-12-09 11:00", by="ai")
    assert (await client.get("/v1/bookings", headers=headers)).json() == []
    response = await client.patch(f"/v1/bookings/{booking.id}", headers=headers, json={"status": "cancelled"})
    assert response.status_code == 404


# ---- Telling the customer -----------------------------------------------------------------------


async def test_when_the_team_moves_a_visit_the_ai_tells_the_customer(
    client, headers, db_session, tenant, monkeypatch
):
    scope = TenantScope(db_session, tenant)
    lead, convo = await lead_and_chat(scope)
    booking = await bookings.book(scope, lead, "2026-12-09 11:00", by="ai", conversation_id=convo.id)
    main = FakeLLM(WrittenMessage(reply="Rohan ji, aapki visit ab Thu 10 Dec 4 baje hai. Theek hai?"))
    monkeypatch.setattr(visit_notices, "get_models", lambda: fake_models(main=main))

    await client.patch(f"/v1/bookings/{booking.id}", headers=headers, json={"slot": "2026-12-10 16:00"})

    prompt = main.system_prompt
    assert "The team has moved the customer's site visit" in prompt
    assert "It was Wed 9 Dec (tomorrow), 11:00 am and is now Thu 10 Dec, 4:00 pm." in prompt
    assert "in Hinglish" in prompt
    sent = await db_session.scalar(select(Message).where(Message.conversation_id == convo.id))
    assert (sent.role, sent.agent) == ("agent", "scheduler")
    assert sent.text.startswith("Rohan ji")


async def test_without_a_model_the_team_is_asked_to_tell_the_customer(
    client, headers, db_session, tenant, monkeypatch
):
    scope = TenantScope(db_session, tenant)
    lead, convo = await lead_and_chat(scope)
    booking = await bookings.book(scope, lead, "2026-12-09 11:00", by="ai", conversation_id=convo.id)
    monkeypatch.setattr(visit_notices, "get_models", lambda: None)

    await client.patch(f"/v1/bookings/{booking.id}", headers=headers, json={"status": "cancelled"})

    notes = list(await db_session.scalars(select(Message).where(Message.conversation_id == convo.id)))
    assert [(m.role, m.text) for m in notes] == [
        ("system", "The site visit was cancelled, but the AI couldn't write to the customer "
         "(no AI model is set up). Please tell them.")
    ]  # fmt: skip


# ---- The AI booking in a chat -------------------------------------------------------------------


def scheduler(*answers):
    return fake_models(fast=FakeLLM(RouteDecision(intent="book_visit")), main=FakeLLM(*answers))


async def chat(scope, monkeypatch, models, text="Kal 11 baje theek hai"):
    from app.agents import runner
    from app.services.pipeline import handle_customer_message

    monkeypatch.setattr(runner, "get_models", lambda: models)
    lead, convo = await lead_and_chat(scope)
    result = await handle_customer_message(scope, convo, text)
    return lead, convo, result


async def test_the_scheduler_books_the_slot_the_customer_agreed_to(scope, monkeypatch):
    from app.schemas import ProjectCreate

    project = await projects.create_project(scope, ProjectCreate(name="Green Meadows", city="Pune"))
    visit = VisitAction(action="book", slot="2026-12-09 11:00", project="green meadows")
    models = scheduler(AgentReply(reply="Done! Wed 9 Dec, 11 am, Green Meadows.", visit=visit))
    lead, convo, result = await chat(scope, monkeypatch, models)

    prompt = models.main.system_prompt
    assert "Visit calendar: it's now Tue 8 Dec 2026, 10:00 (Asia/Kolkata)." in prompt
    assert "- Wed 9 Dec (tomorrow) (2026-12-09): 10:00, 11:00, 12:00" in prompt
    assert "They have no site visit booked." in prompt
    assert prompt.splitlines()[-1].startswith("7. It says a site visit is booked")

    booking = await scope.session.scalar(select(Booking).where(Booking.lead_id == lead.id))
    assert (booking.booked_by, booking.conversation_id, booking.project_id) == ("ai", convo.id, project.id)
    assert lead.stage == "visit_booked"
    assert result.reply.text == "Done! Wed 9 Dec, 11 am, Green Meadows."
    step = next(s for s in result.run.steps if s["name"] == "scheduler")
    assert "booked a visit 2026-12-09 11:00" in step["detail"]
    visits_step = next(s for s in result.run.steps if s["name"] == "visits")
    assert visits_step["kind"] == "tool" and visits_step["detail"].endswith("free slots")


async def test_a_slot_that_isnt_free_is_never_confirmed(scope, monkeypatch):
    wrong = VisitAction(action="book", slot="2026-12-09 21:00")
    models = scheduler(
        AgentReply(reply="Booked for 9 pm!", visit=wrong),
        AgentReply(reply="9 baje visits nahi hote. 6 baje chalega?"),
    )
    lead, convo, result = await chat(scope, monkeypatch, models)

    assert "2026-12-09 21:00 is not one of the free slots" in models.main.system_prompt  # the redo knows why
    assert result.reply.text == "9 baje visits nahi hote. 6 baje chalega?"
    assert await scope.session.scalar(select(Booking).where(Booking.lead_id == lead.id)) is None
    assert convo.status == "ai_handling"


async def test_if_the_redo_still_books_the_wrong_slot_a_person_takes_over(scope, monkeypatch):
    wrong = VisitAction(action="book", slot="2026-12-09 21:00")
    models = scheduler(AgentReply(reply="Booked!", visit=wrong), AgentReply(reply="Booked!!", visit=wrong))
    lead, convo, result = await chat(scope, monkeypatch, models)

    assert result.reply is None  # the customer gets no false confirmation
    assert convo.status == "needs_human"
    note = await scope.session.scalar(select(Message.text).where(Message.role == "system"))
    assert "Couldn't book the visit: 2026-12-09 21:00 is not one of the free slots" in note


async def test_a_reply_that_says_booked_without_booking_is_written_again(scope, monkeypatch):
    # Seen live: "Done! Aapki visit book ho gayi hai" with no visit set. Nothing was booked.
    visit = VisitAction(action="book", slot="2026-12-09 11:00")
    models = scheduler(
        AgentReply(reply="Done! Kal 11 baje book ho gayi 👍", reply_says_visit="booked"),
        AgentReply(reply="Done! Kal 11 baje book ho gayi 👍", reply_says_visit="booked", visit=visit),
    )
    lead, convo, result = await chat(scope, monkeypatch, models)

    assert "the reply says their visit was booked, but `visit` doesn't do that" in models.main.system_prompt
    assert await scope.session.scalar(select(Booking.status).where(Booking.lead_id == lead.id)) == "confirmed"
    assert result.reply.text == "Done! Kal 11 baje book ho gayi 👍"


async def test_a_time_nobody_mentioned_is_not_booked(scope, monkeypatch):
    # Seen live: the AI offered 11 and 3, the customer said "the first one", and it booked 10:00.
    guess = VisitAction(action="book", slot="2026-12-09 10:00")
    right = VisitAction(action="book", slot="2026-12-09 11:00")
    models = scheduler(
        AgentReply(reply="Booked for 10 am!", reply_says_visit="booked", visit=guess),
        AgentReply(reply="Booked for 11 am!", reply_says_visit="booked", visit=right),
    )
    lead, convo, result = await chat(scope, monkeypatch, models, text="11 baje wala theek hai")

    assert "nobody mentioned 10:00" in models.main.system_prompt
    booked = await scope.session.scalar(select(Booking).where(Booking.lead_id == lead.id))
    assert booked.starts_at.astimezone(IST).hour == 11
    assert result.reply.text == "Booked for 11 am!"


def test_a_slot_counts_as_mentioned_in_any_usual_form():
    from app.agents.nodes import _time_mentioned

    assert _time_mentioned("2026-12-10 16:00", "parso shaam 4 baje chalega?")
    assert _time_mentioned("2026-12-10 16:00", "Would 16:00 or 17:00 work?")
    assert _time_mentioned("2026-12-09 12:00", "dopahar ko aa jaunga")
    assert not _time_mentioned("2026-12-09 10:00", "Tomorrow at 11 AM or 3 PM? The first one")
    assert not _time_mentioned("2026-12-09 10:00", "slot 2026-12-09 11:00")  # parts of other times


async def test_a_false_confirmation_is_never_sent(scope, monkeypatch):
    claim = AgentReply(reply="Done, booked!", reply_says_visit="booked")
    lead, convo, result = await chat(scope, monkeypatch, scheduler(claim, claim))

    assert result.reply is None
    assert convo.status == "needs_human"
    assert await scope.session.scalar(select(Booking).where(Booking.lead_id == lead.id)) is None
    note = await scope.session.scalar(select(Message.text).where(Message.role == "system"))
    assert "Couldn't book the visit: the reply says their visit was booked" in note


async def test_other_agents_cant_say_a_visit_was_booked_either(scope, monkeypatch):
    from app.agents import runner
    from app.services.pipeline import handle_customer_message

    claim = AgentReply(reply="Your visit is booked for tomorrow!", reply_says_visit="booked")
    honest = AgentReply(reply="Which day suits you for a visit?")
    models = fake_models(fast=FakeLLM(RouteDecision(intent="question")), main=FakeLLM(claim, honest))
    monkeypatch.setattr(runner, "get_models", lambda: models)
    lead, convo = await lead_and_chat(scope)
    result = await handle_customer_message(scope, convo, "okay thanks")

    assert result.reply.text == "Which day suits you for a visit?"


async def test_the_scheduler_moves_and_cancels_the_customers_visit(scope, monkeypatch):
    move = VisitAction(action="move", slot="2026-12-10 15:00")
    models = scheduler(AgentReply(reply="Shift kar diya: Thu 3 pm.", visit=move))
    from app.agents import runner
    from app.services.pipeline import handle_customer_message

    lead, convo = await lead_and_chat(scope)
    booking = await bookings.book(scope, lead, "2026-12-09 11:00", by="ai", conversation_id=convo.id)
    monkeypatch.setattr(runner, "get_models", lambda: models)
    await handle_customer_message(scope, convo, "Thursday 3 baje kar do")
    assert (
        "Their site visit: Wed 9 Dec (tomorrow), 11:00 am (slot 2026-12-09 11:00)."
        in models.main.system_prompt
    )
    assert (
        bookings.slot_key(booking.starts_at, bookings.visit_settings(scope.tenant).to_hours())
        == "2026-12-10 15:00"
    )

    models = scheduler(AgentReply(reply="Cancel kar diya.", visit=VisitAction(action="cancel")))
    monkeypatch.setattr(runner, "get_models", lambda: models)
    await handle_customer_message(scope, convo, "Cancel kar do please")
    assert booking.status == "cancelled"


async def test_only_the_scheduler_sees_free_slots_but_every_agent_knows_the_visit(scope, monkeypatch):
    lead, convo = await lead_and_chat(scope)
    await bookings.book(scope, lead, "2026-12-09 11:00", by="ai")
    models = fake_models(
        fast=FakeLLM(RouteDecision(intent="question")),
        main=FakeLLM(AgentReply(reply="Parking free hai.", visit=VisitAction(action="cancel"))),
    )
    from app.agents import runner
    from app.services.pipeline import handle_customer_message

    monkeypatch.setattr(runner, "get_models", lambda: models)
    await handle_customer_message(scope, convo, "Parking milegi?")
    prompt = models.main.system_prompt
    assert "Their site visit: Wed 9 Dec (tomorrow), 11:00 am" in prompt
    assert "Free slots:" not in prompt
    assert await bookings.upcoming_for_lead(scope, lead.id) is not None  # support can't cancel


async def test_impossible_visit_hours_are_refused_with_the_reason(client, headers):
    response = await client.patch("/v1/tenant/visit-hours", headers=headers, json={"start": "18:30"})
    assert response.status_code == 422
    assert (
        response.json()["detail"] == "The day must be at least one slot long: check the start and end times"
    )
