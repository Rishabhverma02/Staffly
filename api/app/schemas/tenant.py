from typing import Literal
from uuid import UUID

from pydantic import Field, field_validator

from app.schemas.base import APIModel

Gender = Literal["female", "male"]
Tone = Literal["friendly", "professional"]


class Persona(APIModel):
    """How the AI assistant presents itself to customers. Each business sets its own."""

    name: str = Field(default="Priya", min_length=1, max_length=40)
    # Hindi verbs agree with the speaker ("main check karti hoon" / "karta hoon"), so this is needed.
    gender: Gender = "female"
    tone: Tone = "friendly"
    emojis: bool = True  # an occasional emoji, only when the customer's style allows it

    @field_validator("name")
    @classmethod
    def _clean_name(cls, value: str) -> str:
        value = " ".join(value.split())
        if not value:
            raise ValueError("Enter a name")
        return value


class PersonaUpdate(APIModel):
    name: str | None = Field(default=None, min_length=1, max_length=40)
    gender: Gender | None = None
    tone: Tone | None = None
    emojis: bool | None = None


class TenantOut(APIModel):
    id: UUID
    name: str
    slug: str
    template_id: str
    monthly_ai_cap_inr: int
    persona: Persona

    @field_validator("persona", mode="before")
    @classmethod
    def _defaults(cls, value: object) -> object:
        return value or {}  # stored as {} until the business changes something
