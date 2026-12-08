"""A business's knowledge base: add documents, list and remove them, and search their passages.

Adding a document reads its text, splits it into passages (app/knowledge/chunking.py) and embeds them
(app/knowledge/embeddings.py) in the request: documents are small and the person uploading waits for the
result. Without an embedding model, passages are still stored and found by keywords.
"""

import asyncio
import logging
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import delete, func, literal_column

from app.core.tenancy import TenantScope
from app.db.models import Chunk, Document
from app.knowledge.chunking import split_passages
from app.knowledge.embeddings import Embedder, get_embedder
from app.knowledge.extract import UnreadableDocument, document_kind, extract_text
from app.knowledge.search import TOP_PASSAGES, KnowledgeSearch, Passage, SearchResult, fuse, keywords
from app.services import projects
from app.services.errors import Invalid, NotFound

log = logging.getLogger(__name__)

CANDIDATES = 20  # passages each search returns before fusing
# A loose floor, not a relevance test: with gemini-embedding-001 even unrelated text scores ~0.55, and
# short Hinglish questions score little higher. The agent reads the top passages and cites only what it
# used, so a passage that doesn't answer costs a few tokens, not a wrong reply.
MIN_SIMILARITY = 0.45
QUERY_TIMEOUT_SECONDS = 10.0
MAX_TEXT_CHARS = 500_000
_DEFAULT = object()


async def add_file(
    scope: TenantScope, filename: str, data: bytes, embedder=_DEFAULT, models=_DEFAULT
) -> Document:
    try:
        kind = document_kind(filename)
        text = extract_text(filename, data)
    except UnreadableDocument as error:
        raise Invalid(str(error)) from None
    return await _add(scope, filename, kind, text, len(data), embedder, models)


async def add_text(scope: TenantScope, name: str, text: str, embedder=_DEFAULT, models=_DEFAULT) -> Document:
    if not text.strip():
        raise Invalid("Write or paste some text first.")
    return await _add(scope, name.strip() or "Notes", "text", text, len(text.encode()), embedder, models)


async def _add(scope: TenantScope, name: str, kind: str, text: str, size: int, embedder, models) -> Document:
    if len(text) > MAX_TEXT_CHARS:
        raise Invalid(f"The document has more than {MAX_TEXT_CHARS:,} characters of text. Split it up.")
    embedder = get_embedder() if embedder is _DEFAULT else embedder
    # The time is set here: the database's now() is the same for a whole transaction, and the list is
    # ordered newest first.
    now = datetime.now(UTC)
    doc = scope.add(
        Document(
            name=name[:300], kind=kind, status="processing", size_bytes=size, created_at=now, updated_at=now
        )
    )
    await scope.session.flush()

    passages = split_passages(text)
    vectors: list[list[float]] | list[None] = [None] * len(passages)
    if embedder is not None:
        try:
            # The document's name goes with each passage: "Possession: Dec 2027" means more under a title.
            vectors = await embedder.embed_documents([f"{doc.name}\n\n{p}" for p in passages])
        except Exception as error:
            log.warning("Embedding %s failed", doc.id, exc_info=True)
            doc.status = "failed"
            doc.error = f"The embedding model failed ({type(error).__name__}). Try uploading it again."[:500]
            await scope.session.flush()
            return doc
        doc.embedding_model = embedder.model
    for position, (passage, vector) in enumerate(zip(passages, vectors, strict=True)):
        scope.add(Chunk(document_id=doc.id, position=position, text=passage, embedding=vector))
    doc.chunk_count = len(passages)
    doc.status = "indexed"
    await scope.session.flush()
    await _find_projects(scope, doc, text, models)
    return doc


async def _find_projects(scope: TenantScope, doc: Document, text: str, models) -> None:
    """Add the projects the document describes to the catalog. Never fails the upload: the owner can
    run it again from the Projects page."""
    doc.projects_found = []  # type: ignore[attr-defined]  # reported in the upload's response only
    try:
        kwargs = {} if models is _DEFAULT else {"models": models}
        result = await projects.extract_from_document(scope, doc, text, **kwargs)
    except Exception:
        log.warning("Reading %s for projects failed", doc.id, exc_info=True)
        return
    doc.projects_found = result.created + result.updated  # type: ignore[attr-defined]


async def list_documents(scope: TenantScope) -> list[Document]:
    rows = await scope.session.scalars(
        scope.select(Document).order_by(Document.created_at.desc(), Document.id.desc())
    )
    return list(rows)


async def delete_document(scope: TenantScope, document_id: UUID) -> None:
    doc = await scope.get(Document, document_id)
    if doc is None:
        raise NotFound("Document not found")
    await scope.session.execute(delete(Chunk).where(Chunk.document_id == doc.id))
    await scope.session.delete(doc)
    await scope.session.flush()


async def search(
    scope: TenantScope, query: str, *, limit: int = TOP_PASSAGES, embedder=_DEFAULT
) -> SearchResult:
    """The passages that best answer `query`, from this business's indexed documents."""
    embedder = get_embedder() if embedder is _DEFAULT else embedder
    documents = await scope.session.scalar(
        scope.select(Document, func.count()).where(Document.status == "indexed")
    )
    if not documents:
        return SearchResult(detail="No documents in the knowledge base yet")
    if not query.strip():
        return SearchResult(documents=documents, detail="Nothing to search for")

    by_words = await _keyword_search(scope, query)
    by_meaning: list[Passage] = []
    how = "keywords"
    if embedder is not None:
        try:
            by_meaning = await _vector_search(scope, query, embedder)
            how = f"meaning + keywords · {embedder.model}"
        except Exception as error:  # the model is busy or down: keywords still find exact matches
            log.warning("Knowledge vector search failed; keywords only", exc_info=True)
            how = f"keywords only (embedding failed: {type(error).__name__})"
    passages = fuse(by_meaning, by_words, limit=limit)
    if passages:
        names = ", ".join(dict.fromkeys(p.document_name for p in passages))
        detail = f"Found {len(passages)} passage{'s' * (len(passages) != 1)} in {names} · {how}"
    else:
        detail = f"Nothing relevant in {documents} document{'s' * (documents != 1)} · {how}"
    return SearchResult(passages=passages, documents=documents, detail=detail)


def _passages_query(scope: TenantScope, *extra):
    return (
        scope.select(Chunk, Chunk.id, Chunk.document_id, Document.name, Chunk.text, *extra)
        .join(Document, Document.id == Chunk.document_id)
        .where(Document.status == "indexed")
    )


async def _vector_search(scope: TenantScope, query: str, embedder: Embedder) -> list[Passage]:
    vector = await asyncio.wait_for(embedder.embed_query(query), QUERY_TIMEOUT_SECONDS)
    distance = Chunk.embedding.cosine_distance(vector)
    rows = await scope.session.execute(
        _passages_query(scope, distance.label("distance"))
        .where(Document.embedding_model == embedder.model, Chunk.embedding.is_not(None))
        .order_by(distance)
        .limit(CANDIDATES)
    )
    return [
        Passage(r.id, r.document_id, r.name, r.text, round(1 - r.distance, 4))
        for r in rows
        if 1 - r.distance >= MIN_SIMILARITY
    ]


async def _keyword_search(scope: TenantScope, query: str) -> list[Passage]:
    words = keywords(query)
    if not words:
        return []
    # Any of the words may match (OR); passages with more of them, more often, rank higher.
    tsquery = func.to_tsquery("simple", " | ".join(f"'{w}'" for w in words))
    vector = func.to_tsvector(literal_column("'simple'"), Chunk.text)
    rank = func.ts_rank_cd(vector, tsquery)
    rows = await scope.session.execute(
        _passages_query(scope, rank.label("rank"))
        .where(vector.op("@@")(tsquery))
        .order_by(rank.desc())
        .limit(CANDIDATES)
    )
    return [Passage(r.id, r.document_id, r.name, r.text, float(r.rank)) for r in rows]


def scoped_search(scope: TenantScope) -> KnowledgeSearch:
    """A search bound to one business, for the agents (they don't touch the database themselves)."""

    async def run(query: str) -> SearchResult:
        return await search(scope, query)

    return run
