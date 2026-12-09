"""Industry templates (app/templates/*.yaml): what differs between industries, loaded once."""

from functools import lru_cache
from pathlib import Path

import yaml
from pydantic import BaseModel

from app.schemas.bookings import VisitHoursSettings

TEMPLATES_DIR = Path(__file__).resolve().parents[1] / "templates"


class QualificationField(BaseModel):
    key: str
    label: str
    question: str = ""  # how to ask it, in English
    question_hinglish: str = ""


class IndustryTemplate(BaseModel):
    id: str
    name: str
    qualification_fields: list[QualificationField]
    qualified_when: list[str] = []  # these answers known: a new lead becomes "qualified"
    booking_noun: str = "appointment"
    offering: str = "product or service"  # what customers come to find, e.g. "property"
    assistant_title: str = "sales executive"  # how the AI introduces its role
    # How far above a buyer's budget the AI may suggest options, only after asking. 20 = up to 20% more.
    budget_stretch_pct: int = 0
    # Answers the AI must know before it books a visit (keys of qualification_fields). With a project
    # list, the project to visit is always needed too.
    visit_needs: list[str] = []
    # When a {booking_noun} can happen, until the business sets its own hours in Settings.
    visit_hours: VisitHoursSettings = VisitHoursSettings()
    scoring: dict[str, str] = {}

    @property
    def field_keys(self) -> set[str]:
        return {f.key for f in self.qualification_fields}


@lru_cache
def all_templates() -> dict[str, IndustryTemplate]:
    templates = {}
    for path in sorted(TEMPLATES_DIR.glob("*.yaml")):
        template = IndustryTemplate.model_validate(yaml.safe_load(path.read_text(encoding="utf-8")))
        templates[template.id] = template
    return templates


def get_template(template_id: str) -> IndustryTemplate:
    try:
        return all_templates()[template_id]
    except KeyError:
        raise KeyError(f"No industry template {template_id!r} in {TEMPLATES_DIR}") from None
