"""The knowledge base: storing documents, searching them, the API, and the agents answering from them."""

import pytest
from sqlalchemy import func, select

from app.core.tenancy import TenantScope
from app.db.models import Chunk, Conversation, Lead, Message
from app.services import knowledge
from app.services.errors import Invalid, NotFound
from tests.fakes import FakeEmbedder
from tests.test_knowledge_parts import make_pdf

BROCHURE = """Green Meadows, Baner

2 and 3 BHK apartments. Possession in December 2027. RERA number P52100012345.

Amenities

Clubhouse, swimming pool, gym and a children's play area."""

PRICES = "Price list\n\n2 BHK from ₹85 L. 3 BHK from ₹1.2 Cr. Parking ₹3 L extra."


@pytest.fixture
def scope(db_session, tenant):
    return TenantScope(db_session, tenant)


async def chunks_of(scope, doc):
    return list(await scope.session.scalars(select(Chunk).where(Chunk.document_id == doc.id)))


# ---- Storing documents ----------------------------------------------------------------------------------


async def test_a_document_is_split_and_embedded(scope):
    embedder = FakeEmbedder()
    doc = await knowledge.add_text(scope, "Brochure", BROCHURE, embedder=embedder)

    assert (doc.status, doc.kind, doc.embedding_model, doc.error) == (
        "indexed",
        "text",
        "fake-embedding",
        None,
    )
    chunks = await chunks_of(scope, doc)
    assert doc.chunk_count == len(chunks) >= 1
    assert all(c.embedding is not None and c.tenant_id == scope.tenant_id for c in chunks)
    assert embedder.documents[0].startswith("Brochure\n\n")  # the title goes with each passage


async def test_without_an_embedding_model_passages_are_still_stored(scope):
    doc = await knowledge.add_text(scope, "Brochure", BROCHURE, embedder=None)
    assert (doc.status, doc.embedding_model) == ("indexed", None)
    assert all(c.embedding is None for c in await chunks_of(scope, doc))


async def test_a_failed_embedding_is_saved_as_failed_with_the_reason(scope):
    doc = await knowledge.add_text(
        scope, "Brochure", BROCHURE, embedder=FakeEmbedder(fail=RuntimeError("503"))
    )
    assert doc.status == "failed" and "embedding model failed (RuntimeError)" in doc.error
    assert await chunks_of(scope, doc) == []


async def test_files_are_read_by_type(scope):
    doc = await knowledge.add_file(scope, "Brochure.pdf", make_pdf("Possession December 2027"), embedder=None)
    assert (doc.kind, doc.status, doc.chunk_count) == ("pdf", "indexed", 1)
    with pytest.raises(Invalid, match="isn't supported"):
        await knowledge.add_file(scope, "sheet.xlsx", b"x", embedder=None)
    with pytest.raises(Invalid, match="Write or paste"):
        await knowledge.add_text(scope, "Empty", "  ", embedder=None)


async def test_deleting_a_document_removes_its_passages(scope, other_tenant):
    doc = await knowledge.add_text(scope, "Brochure", BROCHURE, embedder=None)
    await knowledge.delete_document(scope, doc.id)
    assert await scope.session.scalar(select(func.count()).select_from(Chunk)) == 0
    with pytest.raises(NotFound):
        await knowledge.delete_document(scope, doc.id)

    theirs = await knowledge.add_text(
        TenantScope(scope.session, other_tenant), "Theirs", PRICES, embedder=None
    )
    with pytest.raises(NotFound):  # another business's document can't be deleted
        await knowledge.delete_document(scope, theirs.id)


# ---- Searching ------------------------------------------------------------------------------------------


async def test_search_finds_the_passage_that_answers(scope):
    embedder = FakeEmbedder()
    await knowledge.add_text(scope, "Brochure", BROCHURE, embedder=embedder)
    await knowledge.add_text(scope, "Prices", PRICES, embedder=embedder)

    result = await knowledge.search(scope, "3 BHK price and parking", embedder=embedder)

    assert result.passages[0].document_name == "Prices"
    assert result.documents == 2
    assert result.detail.startswith("Found") and "meaning + keywords · fake-embedding" in result.detail


async def test_exact_names_are_found_by_keywords_alone(scope):
    await knowledge.add_text(scope, "Brochure", BROCHURE, embedder=None)
    await knowledge.add_text(scope, "Prices", PRICES, embedder=None)

    result = await knowledge.search(scope, "RERA number kya hai?", embedder=None)

    assert [p.document_name for p in result.passages] == ["Brochure"]
    assert "· keywords" in result.detail


async def test_unrelated_questions_find_nothing(scope):
    embedder = FakeEmbedder()
    await knowledge.add_text(scope, "Prices", PRICES, embedder=embedder)
    result = await knowledge.search(scope, "Do you sell cars?", embedder=embedder)
    assert result.passages == [] and result.detail.startswith("Nothing relevant in 1 document")


async def test_when_the_embedding_model_fails_keywords_still_answer(scope):
    await knowledge.add_text(scope, "Prices", PRICES, embedder=FakeEmbedder())
    result = await knowledge.search(scope, "parking price", embedder=FakeEmbedder(fail=TimeoutError()))
    assert [p.document_name for p in result.passages] == ["Prices"]
    assert "keywords only (embedding failed: TimeoutError)" in result.detail


async def test_passages_from_another_embedding_model_are_compared_by_keywords_only(scope):
    await knowledge.add_text(scope, "Prices", PRICES, embedder=FakeEmbedder(model="old-model"))
    new = FakeEmbedder(model="new-model")
    assert (await knowledge.search(scope, "Do you sell cars?", embedder=new)).passages == []
    assert (await knowledge.search(scope, "parking", embedder=new)).passages  # still found by the word


async def test_search_sees_only_this_business_and_indexed_documents(scope, other_tenant):
    other = TenantScope(scope.session, other_tenant)
    await knowledge.add_text(other, "Their prices", PRICES, embedder=None)
    assert (await knowledge.search(scope, "parking", embedder=None)).detail == (
        "No documents in the knowledge base yet"
    )
    await knowledge.add_text(scope, "Failed", PRICES, embedder=FakeEmbedder(fail=RuntimeError()))
    assert (await knowledge.search(scope, "parking", embedder=None)).passages == []


# ---- API ------------------------------------------------------------------------------------------------


async def test_upload_list_search_and_delete(client, headers):
    files = {"file": ("FAQ.txt", PRICES.encode(), "text/plain")}
    r = await client.post("/v1/knowledge/documents", files=files, headers=headers)
    assert r.status_code == 201, r.text
    doc = r.json()
    assert (doc["name"], doc["kind"], doc["status"], doc["chunkCount"]) == ("FAQ.txt", "text", "indexed", 1)
    assert doc["sizeBytes"] == len(PRICES.encode()) and doc["error"] is None

    r = await client.post(
        "/v1/knowledge/documents/text", json={"name": "Brochure", "text": BROCHURE}, headers=headers
    )
    assert r.status_code == 201, r.text

    listed = (await client.get("/v1/knowledge/documents", headers=headers)).json()
    assert [d["name"] for d in listed] == ["Brochure", "FAQ.txt"]

    r = await client.post("/v1/knowledge/search", json={"query": "parking price"}, headers=headers)
    body = r.json()
    assert body["passages"][0]["documentName"] == "FAQ.txt" and "Parking ₹3 L" in body["passages"][0]["text"]
    assert body["detail"].startswith("Found")

    assert (await client.delete(f"/v1/knowledge/documents/{doc['id']}", headers=headers)).status_code == 204
    assert len((await client.get("/v1/knowledge/documents", headers=headers)).json()) == 1


async def test_unsupported_files_are_refused_with_a_reason(client, headers):
    r = await client.post(
        "/v1/knowledge/documents",
        files={"file": ("prices.xlsx", b"x", "application/octet-stream")},
        headers=headers,
    )
    assert r.status_code == 422 and "isn't supported yet" in r.json()["detail"]


async def test_documents_of_another_business_are_invisible(client, headers, db_session, other_tenant):
    theirs = await knowledge.add_text(TenantScope(db_session, other_tenant), "Theirs", PRICES, embedder=None)
    assert (await client.get("/v1/knowledge/documents", headers=headers)).json() == []
    assert (await client.delete(f"/v1/knowledge/documents/{theirs.id}", headers=headers)).status_code == 404


# ---- Agents answering from the knowledge base ------------------------------------------------------------


async def test_the_reply_is_written_from_the_passages_and_cites_them(scope, monkeypatch):
    from app.agents import runner
    from app.agents.prompts import AgentReply, RouteDecision
    from app.services.pipeline import handle_customer_message
    from tests.fakes import FakeLLM, fake_models

    prices = await knowledge.add_text(scope, "Price list", PRICES, embedder=None)
    await knowledge.add_text(scope, "Brochure", BROCHURE, embedder=None)
    main = FakeLLM(AgentReply(reply="Parking ₹3 L extra hai.", sources=[1, 7]))
    fast = FakeLLM(RouteDecision(intent="question"))
    monkeypatch.setattr(runner, "get_models", lambda: fake_models(fast=fast, main=main))
    lead = scope.add(Lead(name="Rohan", phone="+919876543210", source="s"))
    await scope.session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await scope.session.flush()

    result = await handle_customer_message(scope, convo, "Parking ka price kitna hai?")

    assert '[1] from "Price list":' in main.system_prompt and "Parking ₹3 L extra" in main.system_prompt
    assert result.reply.citations == [
        {
            "docName": "Price list",
            "documentId": str(prices.id),
            "snippet": "Price list 2 BHK from ₹85 L. 3 BHK from ₹1.2 Cr. Parking ₹3 L extra.",
        }
    ]  # [7] doesn't exist, so it isn't cited
    step = next(s for s in result.run.steps if s["name"] == "knowledge")
    assert step["kind"] == "retrieval" and step["detail"].startswith("Found 1 passage in Price list")
    assert "cited [1]" in next(s for s in result.run.steps if s["name"] == "support")["detail"]


async def test_without_matching_passages_the_ai_is_told_it_has_no_facts(scope, monkeypatch):
    from app.agents import runner
    from app.agents.prompts import AgentReply, RouteDecision
    from app.services.pipeline import handle_customer_message
    from tests.fakes import FakeLLM, fake_models

    main = FakeLLM(AgentReply(reply="Main team se confirm karke batati hoon.", sources=[1]))
    monkeypatch.setattr(
        runner, "get_models", lambda: fake_models(fast=FakeLLM(RouteDecision(intent="question")), main=main)
    )
    lead = scope.add(Lead(name="Rohan", phone="+919876543211", source="s"))
    await scope.session.flush()
    convo = scope.add(Conversation(lead_id=lead.id, channel="whatsapp"))
    await scope.session.flush()

    result = await handle_customer_message(scope, convo, "Possession kab hai?")

    assert "none matches this message. Don't state any facts about the business." in main.system_prompt
    assert result.reply.citations is None
    stored = await scope.session.scalar(select(Message).where(Message.id == result.reply.id))
    assert stored.citations is None
    assert next(s for s in result.run.steps if s["name"] == "knowledge")["detail"] == (
        "No documents in the knowledge base yet"
    )


async def test_a_failing_search_still_lets_the_agent_reply():
    from app.agents.prompts import AgentReply, RouteDecision
    from app.agents.runner import run_graph
    from tests.fakes import FakeLLM, fake_models
    from tests.test_llm_agents import state

    async def broken(query):
        raise ConnectionError("db down")

    main = FakeLLM(AgentReply(reply="Team se confirm karke batati hoon."))
    run = await run_graph(
        state("Possession kab hai?"),
        fake_models(fast=FakeLLM(RouteDecision(intent="question")), main=main),
        knowledge=broken,
    )
    assert run.reply and run.state["knowledge"] == []
    assert run.steps[2]["detail"] == "Search failed (ConnectionError)"


def test_passages_with_braces_are_put_in_the_prompt_as_they_are():
    from app.agents.prompts import knowledge_section

    section = knowledge_section("Acme", [{"n": 1, "documentName": "Odd {name}", "text": "Price {x} ₹5 L"}])
    assert '[1] from "Odd {name}":\nPrice {x} ₹5 L' in section
