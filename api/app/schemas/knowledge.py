from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from app.schemas.base import APIModel

DocumentKind = Literal["pdf", "docx", "text"]
DocumentStatus = Literal["processing", "indexed", "failed"]


class DocumentOut(APIModel):
    id: UUID
    name: str
    kind: DocumentKind
    status: DocumentStatus
    size_bytes: int
    chunk_count: int
    error: str | None
    created_at: datetime
    # Upload only: projects found in it and added to the catalog (or updated there) for review.
    projects_found: list[str] = []


class TextDocumentCreate(APIModel):
    """Text typed or pasted in the dashboard, such as FAQs or project details."""

    name: str = Field(min_length=1, max_length=300)
    text: str = Field(min_length=1, max_length=500_000)


class KnowledgeQuery(APIModel):
    query: str = Field(min_length=1, max_length=500)


class PassageOut(APIModel):
    document_id: UUID
    document_name: str
    text: str
    score: float


class KnowledgeSearchOut(APIModel):
    passages: list[PassageOut]
    detail: str  # how the search went, e.g. "Found 2 passages in Brochure.pdf · meaning + keywords"
