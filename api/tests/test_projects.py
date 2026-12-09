"""The project catalog: the API, finding projects in documents, and agents recommending them."""

import pytest
from sqlalchemy import select

from app.catalog.extraction import ExtractedConfiguration, ExtractedProject, ExtractedProjects
from app.core.tenancy import TenantScope
from app.db.models import Conversation, Lead, Message, Project
from app.services import knowledge, projects
from tests.fakes import FakeLLM, fake_models

MEADOWS = {
    "name": "Green Meadows",
    "city": "Pune",
    "locality": "Baner",
    "status": "under_construction",
    "possession": "Dec 2027",
    "configurations": [
        {"label": "2 BHK", "carpetSqft": 780, "priceMinInr": 8_500_000, "priceMaxInr": 9_200_000},
        {"label": "3 BHK", "carpetSqft": 1100, "priceMinInr": 11_800_000, "priceMaxInr": 13_000_000},
    ],
    "highlights": ["Clubhouse and pool", " 15 min to Hinjewadi ", ""],
    "investmentPoints": ["Strong rental demand from IT professionals"],
}


@pytest.fixture
def scope(db_session, tenant):
    return TenantScope(db_session, tenant)


def extracted(name="Green Meadows", city="Pune", *configs, **extra) -> ExtractedProject:
    return ExtractedProject(
        name=name,
        city=city,
        configurations=[ExtractedConfiguration(label=label, price_min_lakh=lakh) for label, lakh in configs],
        **extra,
    )


# ---- API -------------------------------------------------------------------------------------------


async def test_add_list_change_and_remove_a_project(client, headers):
    r = await client.post("/v1/projects", json=MEADOWS, headers=headers)
    assert r.status_code == 201, r.text
    created = r.json()
    assert (created["priceMinInr"], created["priceMaxInr"]) == (8_500_000, 13_000_000)
    assert created["highlights"] == ["Clubhouse and pool", "15 min to Hinjewadi"]
    assert (created["source"], created["needsReview"], created["isActive"]) == ("manual", False, True)

    r = await client.patch(f"/v1/projects/{created['id']}", json={"isActive": False}, headers=headers)
    assert r.json()["isActive"] is False
    configs = [{"label": "2 BHK", "priceMinInr": 9_000_000}]
    r = await client.patch(f"/v1/projects/{created['id']}", json={"configurations": configs}, headers=headers)
    assert (r.json()["priceMinInr"], r.json()["priceMaxInr"]) == (9_000_000, 9_000_000)

    assert [p["name"] for p in (await client.get("/v1/projects", headers=headers)).json()] == [
        "Green Meadows"
    ]
    assert (await client.delete(f"/v1/projects/{created['id']}", headers=headers)).status_code == 204
    assert (await client.get(f"/v1/projects/{created['id']}", headers=headers)).status_code == 404


async def test_invalid_projects_are_refused(client, headers):
    bad_prices = {
        **MEADOWS,
        "configurations": [{"label": "2 BHK", "priceMinInr": 9_000_000, "priceMaxInr": 1}],
    }
    r = await client.post("/v1/projects", json=bad_prices, headers=headers)
    assert r.status_code == 422 and "lowest price is above the highest" in r.text
    assert (
        await client.post("/v1/projects", json={**MEADOWS, "city": ""}, headers=headers)
    ).status_code == 422


async def test_projects_of_another_business_are_invisible(client, headers, db_session, other_tenant):
    from app.schemas import ProjectCreate

    theirs = await projects.create_project(TenantScope(db_session, other_tenant), ProjectCreate(**MEADOWS))
    assert (await client.get("/v1/projects", headers=headers)).json() == []
    for method in ("get", "delete"):
        assert (
            await getattr(client, method)(f"/v1/projects/{theirs.id}", headers=headers)
        ).status_code == 404
    assert (
        await client.patch(f"/v1/projects/{theirs.id}", json={"city": "X"}, headers=headers)
    ).status_code == 404


async def test_editing_a_found_project_marks_it_reviewed_but_switching_it_off_does_not(scope):
    from app.schemas import ProjectUpdate

    doc = await knowledge.add_text(scope, "Brochure", "Green Meadows, Baner", embedder=None, models=None)
    await projects.extract_from_document(
        scope, doc, "...", fake_models(main=FakeLLM(ExtractedProjects(projects=[extracted()])))
    )
    found = (await projects.list_projects(scope))[0]
    assert found.needs_review

    await projects.update_project(scope, found.id, ProjectUpdate(is_active=False))
    assert found.needs_review  # only switched off
    await projects.update_project(scope, found.id, ProjectUpdate(locality="Baner"))
    assert not found.needs_review


# ---- Finding projects in documents -----------------------------------------------------------------


async def test_an_uploaded_brochure_adds_its_projects_for_review(scope):
    main = FakeLLM(
        ExtractedProjects(
            projects=[
                extracted(
                    "Green Meadows", "Pune", ("2 BHK", 85), locality="Baner", status="Under Construction"
                )
            ]
        )
    )

    doc = await knowledge.add_text(
        scope,
        "Brochure",
        "Green Meadows, Baner, Pune. 2 BHK from Rs 85 lakh.",
        embedder=None,
        models=fake_models(main=main),
    )

    assert doc.projects_found == ["Green Meadows"]
    assert 'Document "Brochure":' in main.calls[0][1][1]["content"]
    project = (await projects.list_projects(scope))[0]
    assert (project.source, project.needs_review, project.source_document_id) == ("document", True, doc.id)
    assert (project.locality, project.status, project.price_min_inr) == (
        "Baner",
        "under_construction",
        8_500_000,
    )


async def test_a_price_list_completes_a_found_project_but_never_a_saved_one(scope):
    from app.schemas import ProjectCreate

    await projects.create_project(
        scope, ProjectCreate(**{**MEADOWS, "name": "Skyline", "configurations": []})
    )
    brochure = await knowledge.add_text(scope, "Brochure", "x", embedder=None, models=None)
    first = ExtractedProjects(projects=[extracted("Green Meadows", "Pune", ("3 BHK", None))])
    await projects.extract_from_document(scope, brochure, "x", fake_models(main=FakeLLM(first)))

    prices = ExtractedProjects(
        projects=[
            extracted("GREEN MEADOWS", "Pune", ("3BHK", 118), ("2 BHK", 85)),
            extracted("Skyline", "Pune", ("2 BHK", 45)),
        ]
    )
    result = await projects.extract_from_document(scope, brochure, "x", fake_models(main=FakeLLM(prices)))

    assert (result.created, result.updated, result.unchanged) == ([], ["Green Meadows"], ["Skyline"])
    by_name = {p.name: p for p in await projects.list_projects(scope)}
    assert [c["label"] for c in by_name["Green Meadows"].configurations] == ["3 BHK", "2 BHK"]
    assert by_name["Green Meadows"].price_min_inr == 8_500_000
    assert by_name["Skyline"].configurations == []  # the owner's version wins


async def test_a_failed_reading_never_fails_the_upload(scope):
    doc = await knowledge.add_text(
        scope, "FAQ", "Q: Loan? A: Yes", embedder=None, models=fake_models(main=FakeLLM(RuntimeError("503")))
    )
    assert (doc.status, doc.projects_found) == ("indexed", [])


async def test_reading_all_documents_from_the_projects_page(client, headers, monkeypatch, db_session, tenant):
    scope = TenantScope(db_session, tenant)
    await knowledge.add_text(scope, "Brochure", "Green Meadows", embedder=None, models=None)
    await knowledge.add_text(scope, "FAQ", "Loans", embedder=None, models=None)
    main = FakeLLM(ExtractedProjects(projects=[extracted()]), ExtractedProjects())
    monkeypatch.setattr(projects, "get_models", lambda: fake_models(main=main))

    r = await client.post("/v1/projects/extract", headers=headers)

    assert r.json() == {
        "created": ["Green Meadows"],
        "updated": [],
        "unchanged": [],
        "detail": "Read 2 documents: 1 new to review",
    }
    monkeypatch.setattr(projects, "get_models", lambda: None)
    r = await client.post("/v1/projects/extract", headers=headers)
    assert r.json()["detail"] == "No AI model is set up, so documents can't be read for projects"


# ---- Agents recommending projects ------------------------------------------------------------------


async def test_the_agent_is_given_matching_projects_and_interest_is_saved(scope, monkeypatch):
    from app.agents import runner
    from app.agents.prompts import AgentReply, RouteDecision
    from app.catalog.matching import BuyerNeeds
    from app.schemas import ProjectCreate
    from app.services.pipeline import handle_customer_message

    await projects.create_project(scope, ProjectCreate(**MEADOWS))
    await projects.create_project(
        scope, ProjectCreate(**{**MEADOWS, "name": "Marina Bay", "city": "Chennai", "locality": "OMR"})
    )
    await projects.create_project(scope, ProjectCreate(**{**MEADOWS, "name": "Old Tower", "isActive": False}))
    needs = BuyerNeeds(city="Pune", budget_max_lakh=80, configuration="2 BHK", purpose="living")
    fast = FakeLLM(RouteDecision(intent="new_enquiry", needs=needs))
    main = FakeLLM(
        AgentReply(reply="Green Meadows dekhiye...", interested_in=["green meadows", "Made Up Towers"])
    )
    monkeypatch.setattr(runner, "get_models", lambda: fake_models(fast=fast, main=main))
    lead = scope.add(Lead(name="Rohan", phone="+919800000009", source="s"))
    await scope.session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await scope.session.flush()

    result = await handle_customer_message(scope, convo, "Pune mein 2BHK chahiye, 80 lakh tak, rehne ke liye")

    prompt = main.system_prompt
    assert "has 2 projects" in prompt  # the inactive one isn't offered
    assert (
        "1. Green Meadows, Baner, Pune: STRETCH: about 5 lakh above their budget. They haven't agreed "
        "to pay more: don't name or describe it yet." in prompt
    )
    assert "the nearest option is about 5 lakh above it (up to 20% above is allowed)" in prompt
    # repeated in the last checks, which models follow most closely
    assert prompt.splitlines()[-2] == (
        "7. It doesn't name or describe a STRETCH project (they haven't agreed to go above their budget)."
    )
    assert "Not suitable (not in Pune), don't suggest: Marina Bay." in prompt
    assert "How to sell, like a good property consultant" in prompt
    assert "Saved from earlier in the conversation" in fast.system_prompt
    step = next(s for s in result.run.steps if s["name"] == "projects")
    assert step["kind"] == "tool"
    assert step["detail"] == (
        "Buyer: Pune · ≤ 80 L · 2 BHK · living. 1 of 2 suit: Green Meadows (stretch +5 L); "
        "left out Marina Bay (not in Pune)"
    )
    stored = await scope.session.scalar(select(Lead).where(Lead.id == lead.id))
    assert stored.interests == ["Green Meadows"]  # the real name only, once
    assert "interested in Green Meadows" in result.run.steps[-1]["detail"]


async def test_a_project_the_customer_names_is_saved_as_an_interest_even_if_the_model_forgets(
    scope, monkeypatch
):
    from app.agents import runner
    from app.agents.prompts import AgentReply, RouteDecision
    from app.schemas import ProjectCreate
    from app.services.pipeline import handle_customer_message

    await projects.create_project(scope, ProjectCreate(**MEADOWS))
    await projects.create_project(scope, ProjectCreate(**{**MEADOWS, "name": "Marina Bay"}))
    fast = FakeLLM(RouteDecision(intent="question"))
    main = FakeLLM(AgentReply(reply="Bilkul, details bhejti hoon.", interested_in=[]))
    monkeypatch.setattr(runner, "get_models", lambda: fake_models(fast=fast, main=main))
    lead = scope.add(Lead(name="Rohan", phone="+919800000010", source="s"))
    await scope.session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await scope.session.flush()

    await handle_customer_message(scope, convo, "GREEN-MEADOWS ke baare mein aur batao")

    stored = await scope.session.scalar(select(Lead).where(Lead.id == lead.id))
    assert stored.interests == ["Green Meadows"]


async def test_without_projects_the_agent_works_from_documents_alone(scope, monkeypatch):
    from app.agents import runner
    from app.agents.prompts import AgentReply, RouteDecision
    from app.services.pipeline import handle_customer_message

    main = FakeLLM(AgentReply(reply="Bataiye, kya dekh rahe hain?"))
    monkeypatch.setattr(
        runner,
        "get_models",
        lambda: fake_models(fast=FakeLLM(RouteDecision(intent="new_enquiry")), main=main),
    )
    lead = scope.add(Lead(name="Rohan", phone="+919800000010", source="s"))
    await scope.session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await scope.session.flush()

    result = await handle_customer_message(scope, convo, "Hi")

    assert "Project list" not in main.system_prompt and "How to sell" not in main.system_prompt
    assert (
        next(s for s in result.run.steps if s["name"] == "projects")["detail"]
        == "No projects in the catalog yet"
    )


async def test_when_the_router_fails_saved_answers_still_drive_matching(scope):
    from app.agents.prompts import AgentReply
    from app.agents.runner import run_graph
    from app.catalog.matching import ProjectInfo
    from tests.test_llm_agents import state

    async def catalog():
        return [ProjectInfo(id="1", name="Green Meadows", city="Pune")]

    main = FakeLLM(AgentReply(reply="Ji, batata hoon."))
    run = await run_graph(
        state("Kuch dikhao", qualification={"budget": "40 L", "purpose": "invest"}),
        fake_models(fast=FakeLLM(RuntimeError("quota")), main=main),
        catalog=catalog,
    )
    assert run.state["needs"]["budget_max_lakh"] == 40 and run.state["needs"]["purpose"] == "investment"
    assert run.steps[3]["detail"].startswith("Buyer: ≤ 40 L · investment. 1 of 1 suit")


async def test_inactive_projects_are_never_recommended(scope):
    from app.schemas import ProjectCreate

    await projects.create_project(scope, ProjectCreate(**{**MEADOWS, "isActive": False}))
    assert await projects.active_projects(scope) == []
    assert (await scope.session.scalar(select(Project))).is_active is False


async def test_projects_found_in_documents_are_recommended_only_once_reviewed(scope):
    from app.schemas import ProjectCreate, ProjectUpdate

    project = await projects.create_project(scope, ProjectCreate(**MEADOWS))
    project.needs_review = True  # as if read from a brochure
    await scope.session.flush()
    assert await projects.active_projects(scope) == []

    await projects.update_project(scope, project.id, ProjectUpdate(needs_review=False))
    assert [p.name for p in await projects.active_projects(scope)] == [MEADOWS["name"]]


async def _chat_with_no_match(scope, monkeypatch, needs):
    from app.agents import runner
    from app.agents.prompts import AgentReply, RouteDecision
    from app.schemas import ProjectCreate
    from app.services.pipeline import handle_customer_message

    await projects.create_project(scope, ProjectCreate(**MEADOWS))  # in Pune
    fast = FakeLLM(RouteDecision(intent="new_enquiry", needs=needs))
    main = FakeLLM(AgentReply(reply="Abhi Navi Mumbai mein kuch nahi hai, team aapse baat karegi."))
    monkeypatch.setattr(runner, "get_models", lambda: fake_models(fast=fast, main=main))
    lead = scope.add(Lead(name="Rohan", phone="+919800000011", source="s"))
    await scope.session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await scope.session.flush()
    result = await handle_customer_message(scope, convo, "Navi Mumbai mein ghar chahiye, 80 lakh se 1 cr")
    return convo, result, main.system_prompt


async def test_when_nothing_fits_a_known_buyer_the_team_takes_over_with_a_summary(scope, monkeypatch):
    from app.catalog.matching import BuyerNeeds

    needs = BuyerNeeds(city="Navi Mumbai", budget_max_lakh=100, purpose="living")
    convo, result, prompt = await _chat_with_no_match(scope, monkeypatch, needs)

    assert "a colleague takes over after this message" in prompt
    assert result.reply is not None  # the customer is told honestly first
    assert convo.status == "needs_human"
    notes = await scope.session.scalars(
        select(Message.text).where(Message.conversation_id == convo.id, Message.role == "system")
    )
    assert list(notes) == [
        "The AI handed this chat to a person: No project fits: Navi Mumbai · ≤ 100 L · living"
    ]


async def test_when_nothing_fits_yet_the_agent_asks_what_the_team_needs_and_keeps_the_chat(
    scope, monkeypatch
):
    from app.catalog.matching import BuyerNeeds

    convo, result, prompt = await _chat_with_no_match(scope, monkeypatch, BuyerNeeds(city="Navi Mumbai"))

    assert "Don't promise yet that the team will check." in prompt
    assert convo.status == "ai_handling"
