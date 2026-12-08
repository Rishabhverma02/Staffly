from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field, field_validator, model_validator

from app.schemas.base import APIModel

ProjectStatus = Literal["upcoming", "under_construction", "ready"]
ProjectSource = Literal["manual", "document"]


class ProjectConfiguration(APIModel):
    label: str = Field(min_length=1, max_length=50, examples=["3 BHK"])
    carpet_sqft: int | None = Field(default=None, ge=1, le=1_000_000)
    price_min_inr: int | None = Field(default=None, ge=0, examples=[11800000])
    price_max_inr: int | None = Field(default=None, ge=0, examples=[13000000])

    @model_validator(mode="after")
    def _min_below_max(self) -> "ProjectConfiguration":
        if self.price_min_inr and self.price_max_inr and self.price_min_inr > self.price_max_inr:
            raise ValueError(f"{self.label}: the lowest price is above the highest")
        return self


Point = str


def _clean_points(points: list[str]) -> list[str]:
    cleaned = [p.strip()[:200] for p in points if p and p.strip()]
    if len(cleaned) > 12:
        raise ValueError("At most 12 points")
    return cleaned


class ProjectFields(APIModel):
    name: str = Field(min_length=1, max_length=200)
    city: str = Field(min_length=1, max_length=100)
    locality: str | None = Field(default=None, max_length=200)
    status: ProjectStatus = "under_construction"
    possession: str | None = Field(default=None, max_length=200)
    configurations: list[ProjectConfiguration] = Field(default_factory=list, max_length=30)
    highlights: list[str] = Field(default_factory=list)
    investment_points: list[str] = Field(default_factory=list)
    is_active: bool = True

    _points = field_validator("highlights", "investment_points")(_clean_points)


class ProjectCreate(ProjectFields):
    pass


class ProjectUpdate(APIModel):
    """Only the fields sent change. Editing any detail marks a found project as reviewed."""

    name: str | None = Field(default=None, min_length=1, max_length=200)
    city: str | None = Field(default=None, min_length=1, max_length=100)
    locality: str | None = Field(default=None, max_length=200)
    status: ProjectStatus | None = None
    possession: str | None = Field(default=None, max_length=200)
    configurations: list[ProjectConfiguration] | None = Field(default=None, max_length=30)
    highlights: list[str] | None = None
    investment_points: list[str] | None = None
    is_active: bool | None = None
    needs_review: bool | None = None

    @field_validator("highlights", "investment_points")
    @classmethod
    def _points(cls, value: list[str] | None) -> list[str] | None:
        return None if value is None else _clean_points(value)


class ProjectOut(ProjectFields):
    id: UUID
    price_min_inr: int | None
    price_max_inr: int | None
    source: ProjectSource
    needs_review: bool
    source_document_id: UUID | None
    created_at: datetime
    updated_at: datetime


class ProjectExtraction(APIModel):
    """What reading the documents for projects did."""

    created: list[str]  # new projects, to review
    updated: list[str]  # found projects not yet reviewed, with details added
    unchanged: list[str]  # projects the owner already saved: never changed by extraction
    detail: str
