"""Input validation that doesn't need a database."""

import pytest
from pydantic import ValidationError

from app.schemas import LeadCreate, LeadUpdate, normalize_phone


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("9876543210", "+919876543210"),  # bare Indian mobile
        ("98765 43210", "+919876543210"),
        ("098765-43210", "+919876543210"),  # leading trunk 0
        ("919876543210", "+919876543210"),  # country code without +
        ("+91 98765 43210", "+919876543210"),
        ("0091 98765 43210", "+919876543210"),  # international 00 prefix
        ("+44 7911 123456", "+447911123456"),  # other countries kept
        ("+1 (415) 555-0100", "+14155550100"),
    ],
)
def test_phone_is_normalized_to_e164(raw, expected):
    assert normalize_phone(raw) == expected


@pytest.mark.parametrize("raw", ["12345", "abcdefghij", "5876543210", "+0123456789", ""])
def test_invalid_phone_is_rejected(raw):
    with pytest.raises(ValueError, match="valid phone"):
        normalize_phone(raw)


def test_lead_needs_phone_or_email():
    with pytest.raises(ValidationError, match="phone number or an email"):
        LeadCreate(source="test")
    assert LeadCreate(source="test", email="a@b.example").email == "a@b.example"


def test_lead_accepts_camel_case_and_strips_whitespace():
    lead = LeadCreate.model_validate({"source": " Website ", "phone": "9876543210", "ownerUserId": None})
    assert lead.source == "Website"
    assert lead.phone == "+919876543210"


def test_bad_stage_and_email_are_rejected():
    with pytest.raises(ValidationError):
        LeadCreate(source="t", phone="9876543210", stage="maybe")
    with pytest.raises(ValidationError):
        LeadCreate(source="t", email="not-an-email")


def test_too_many_qualification_fields_are_rejected():
    with pytest.raises(ValidationError, match="At most 30"):
        LeadCreate(source="t", phone="9876543210", qualification={f"k{i}": "v" for i in range(31)})


def test_update_refuses_null_stage_but_allows_null_name():
    with pytest.raises(ValidationError, match="stage can't be null"):
        LeadUpdate(stage=None)
    assert LeadUpdate(name=None).model_dump(exclude_unset=True) == {"name": None}
