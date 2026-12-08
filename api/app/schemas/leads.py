import re
from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AfterValidator, EmailStr, Field, StringConstraints, model_validator

from app.schemas.base import APIModel

LeadStage = Literal["new", "qualified", "visit_booked", "negotiation", "won", "lost"]
LeadScore = Literal["hot", "warm", "cold"]

_PHONE_CHARS = re.compile(r"[\s\-().]")
_PHONE = re.compile(r"^\+[1-9]\d{7,14}$")  # E.164


def normalize_phone(value: str) -> str:
    """Store phones in E.164 (+919876543210). A bare 10-digit Indian mobile gets +91."""
    digits = _PHONE_CHARS.sub("", value)
    if digits.startswith("00"):
        digits = "+" + digits[2:]
    if re.fullmatch(r"[6-9]\d{9}", digits):
        digits = "+91" + digits
    elif re.fullmatch(r"0[6-9]\d{9}", digits):
        digits = "+91" + digits[1:]
    elif not digits.startswith("+") and re.fullmatch(r"91[6-9]\d{9}", digits):
        digits = "+" + digits
    if not _PHONE.fullmatch(digits):
        raise ValueError("Enter a valid phone number, for example +91 98765 43210")
    return digits


Phone = Annotated[str, AfterValidator(normalize_phone)]
QualificationKey = Annotated[str, StringConstraints(min_length=1, max_length=50)]
QualificationValue = Annotated[str, StringConstraints(max_length=300)]


def _limit_keys(value: dict | None) -> dict | None:
    if value is not None and len(value) > 30:
        raise ValueError("At most 30 qualification fields")
    return value


class LeadCreate(APIModel):
    name: str | None = Field(default=None, max_length=200)
    phone: Phone | None = None
    email: EmailStr | None = None
    source: str = Field(min_length=1, max_length=50, examples=["Meta Lead Ad"])
    stage: LeadStage = "new"
    score: LeadScore = "cold"
    qualification: Annotated[dict[QualificationKey, QualificationValue], AfterValidator(_limit_keys)] = {}
    owner_user_id: UUID | None = None

    @model_validator(mode="after")
    def _phone_or_email(self) -> "LeadCreate":
        if not self.phone and not self.email:
            raise ValueError("A lead needs a phone number or an email")
        return self


class LeadUpdate(APIModel):
    """Only the fields sent are changed.

    `qualification` is merged into the existing answers; send a key with null to remove it.
    """

    name: str | None = Field(default=None, max_length=200)
    phone: Phone | None = None
    email: EmailStr | None = None
    stage: LeadStage | None = None
    score: LeadScore | None = None
    qualification: (
        Annotated[dict[QualificationKey, QualificationValue | None], AfterValidator(_limit_keys)] | None
    ) = None
    owner_user_id: UUID | None = None

    @model_validator(mode="after")
    def _no_null_required_fields(self) -> "LeadUpdate":
        for field in ("stage", "score"):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} can't be null")
        return self


class LeadOut(APIModel):
    id: UUID
    name: str | None
    phone: str | None
    email: str | None
    source: str
    stage: LeadStage
    score: LeadScore
    qualification: dict[str, str]
    interests: list[str]  # the business's projects the customer showed interest in
    first_reply_seconds: int | None
    owner_user_id: UUID | None
    created_at: datetime
    updated_at: datetime
