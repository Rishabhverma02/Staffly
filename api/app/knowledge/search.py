"""Combining the two searches of the knowledge base, and the query they search for.

Passages are found two ways: by meaning (embeddings, which also match Hinglish questions to English
brochures) and by words (Postgres full-text, which catches exact names like "Tower B" or a RERA number).
Their rankings are merged with reciprocal rank fusion: a passage ranked high by either search ranks high.
"""

import re
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from uuid import UUID

RRF_K = 60  # the usual constant: dampens the gap between the first few ranks
TOP_PASSAGES = 4  # how many passages the agent reads
SNIPPET_CHARS = 160

_WORD = re.compile(r"[^\W_]+", re.UNICODE)
# Words that match almost any passage and say nothing about the question (English and Hinglish).
_STOPWORDS = set(
    """a an and are as at be by can do does for from has have hi hello how i in is it its me my of on or
    our please the this that to was we what when where which who why will with you your
    aap aapka aapke aapki hai hain ho hoga hogi ka ke ki kya ko koi kuch kuchh mai main me mein mujhe
    na nahi ne se tha thi to toh ye yeh wo woh ji bhi bhai sir haan ha ok okay""".split()
)


@dataclass(frozen=True)
class Passage:
    chunk_id: UUID
    document_id: UUID
    document_name: str
    text: str
    score: float = 0.0


@dataclass
class SearchResult:
    passages: list[Passage] = field(default_factory=list)
    documents: int = 0  # indexed documents the business has
    detail: str = ""  # for the trace: how the search went


KnowledgeSearch = Callable[[str], Awaitable[SearchResult]]


def keywords(query: str) -> list[str]:
    """The query's meaningful words, for full-text search."""
    words = [w.lower() for w in _WORD.findall(query)]
    return list(dict.fromkeys(w for w in words if w not in _STOPWORDS and (len(w) > 1 or w.isdigit())))


def fuse(*rankings: list[Passage], limit: int = TOP_PASSAGES) -> list[Passage]:
    """Merge rankings (best first) into one, by reciprocal rank fusion."""
    scores: dict[UUID, float] = {}
    passages: dict[UUID, Passage] = {}
    for ranking in rankings:
        for rank, passage in enumerate(ranking):
            scores[passage.chunk_id] = scores.get(passage.chunk_id, 0.0) + 1 / (RRF_K + rank + 1)
            passages.setdefault(passage.chunk_id, passage)
    best = sorted(scores, key=lambda cid: scores[cid], reverse=True)[:limit]
    return [
        Passage(p.chunk_id, p.document_id, p.document_name, p.text, round(scores[cid], 5))
        for cid in best
        if (p := passages[cid])
    ]


def search_query(customer_messages: list[str]) -> str:
    """What to search for: the latest message, with the one before it when it's a short follow-up.

    "Uska price?" means nothing alone; with the previous "Baner 3BHK ke baare mein batao" it does.
    """
    if not customer_messages:
        return ""
    latest = customer_messages[-1].strip()
    if len(customer_messages) > 1 and len(latest.split()) < 6:
        return f"{customer_messages[-2].strip()}\n{latest}"
    return latest
