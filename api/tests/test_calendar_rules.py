"""Visit slots: which times can be booked. Pure functions, no database."""

from datetime import UTC, date, datetime, time

import pytest
from pydantic import ValidationError

from app.calendar.slots import (
    VisitHours,
    describe_free_slots,
    describe_hours,
    free_slots,
    is_valid_slot,
    parse_slot_key,
    slot_key,
    slot_starts,
    when_label,
)
from app.schemas.bookings import VisitHoursSettings

HOURS = VisitHours(days=(0, 1, 2, 3, 4, 5), start=time(10), end=time(13), slot_minutes=60, days_ahead=6)
NOW = datetime(2026, 12, 8, 4, 30, tzinfo=UTC)  # Tue 8 Dec 2026, 10:00 in India
IST = HOURS.tz


def at(day: int, hour: int, minute: int = 0) -> datetime:
    return datetime(2026, 12, day, hour, minute, tzinfo=IST)


def keys(slots):
    return [slot_key(s, HOURS) for s in slots]


def test_a_day_is_cut_into_slots_that_end_by_closing_time():
    assert slot_starts(HOURS, date(2026, 12, 8)) == [at(8, 10), at(8, 11), at(8, 12)]
    assert slot_starts(HOURS, date(2026, 12, 13)) == []  # Sunday: closed
    ninety = VisitHours(start=time(10), end=time(13), slot_minutes=90)
    assert slot_starts(ninety, date(2026, 12, 8)) == [at(8, 10), at(8, 11, 30)]


def test_free_slots_need_notice_skip_closed_days_and_stop_at_the_horizon():
    slots = free_slots(HOURS, [], NOW)
    assert keys(slots)[:2] == ["2026-12-08 12:00", "2026-12-09 10:00"]  # 10:00 and 11:00 are too soon
    assert not any(s.date() == date(2026, 12, 13) for s in slots)  # Sunday
    assert slots[-1] == at(14, 12)  # Monday, six days ahead


def test_a_slot_is_full_once_it_has_as_many_visits_as_the_business_can_take():
    booked = [at(9, 10), at(9, 11), at(9, 11)]
    one_at_a_time = free_slots(HOURS, booked, NOW)
    assert at(9, 10) not in one_at_a_time and at(9, 11) not in one_at_a_time and at(9, 12) in one_at_a_time
    two_at_a_time = VisitHours(**{**HOURS.__dict__, "per_slot": 2})
    slots = free_slots(two_at_a_time, booked, NOW)
    assert at(9, 10) in slots and at(9, 11) not in slots
    # The same moment written in UTC counts against the same slot.
    assert at(9, 12) not in free_slots(HOURS, [datetime(2026, 12, 9, 6, 30, tzinfo=UTC)], NOW)


def test_only_slot_starts_inside_the_hours_are_valid():
    assert is_valid_slot(HOURS, at(9, 11))
    assert not is_valid_slot(HOURS, at(9, 11, 30))  # between slots
    assert not is_valid_slot(HOURS, at(9, 13))  # would end after closing
    assert not is_valid_slot(HOURS, at(13, 11))  # Sunday


def test_slot_names_round_trip_and_bad_ones_are_refused():
    assert slot_key(datetime(2026, 12, 9, 5, 30, tzinfo=UTC), HOURS) == "2026-12-09 11:00"
    assert parse_slot_key(" 2026-12-09 11:00 ", HOURS) == at(9, 11)
    assert parse_slot_key("Wednesday 11am", HOURS) is None
    assert parse_slot_key(None, HOURS) is None


def test_the_ai_sees_one_line_per_day_with_today_and_tomorrow_marked():
    text = describe_free_slots(free_slots(HOURS, [at(9, 10)], NOW), HOURS, NOW)
    lines = text.splitlines()
    assert lines[0] == "- Tue 8 Dec (today) (2026-12-08): 12 pm"
    assert lines[1] == "- Wed 9 Dec (tomorrow) (2026-12-09): 11 am, 12 pm (taken: 10 am)"
    assert lines[4] == "- Sat 12 Dec (2026-12-12): 10 am, 11 am, 12 pm"
    assert when_label(at(12, 15, 30), HOURS, NOW) == "Sat 12 Dec, 3:30 pm"


def test_hours_are_described_simply():
    assert describe_hours(HOURS) == "Mon–Sat, 10 am–1 pm"
    assert describe_hours(VisitHours()) == "every day, 10 am–7 pm"
    assert describe_hours(VisitHours(days=(0, 2, 4))) == "Mon, Wed, Fri, 10 am–7 pm"


def test_visit_hour_settings_are_checked():
    settings = VisitHoursSettings(days=[5, 1, 1], start="9:30", end="18:00", slotMinutes=45)
    assert (settings.days, settings.start) == ([1, 5], "09:30")
    assert settings.to_hours().notice_minutes == 120
    for bad in (
        {"days": []},
        {"days": [7]},
        {"start": "9am"},
        {"start": "18:00", "end": "10:00"},
        {"start": "10:00", "end": "10:30", "slotMinutes": 60},
        {"timezone": "Mars/Olympus"},
        {"visitsPerSlot": 0},
    ):
        with pytest.raises(ValidationError):
            VisitHoursSettings(**bad)


def test_visit_times_in_documents_point_to_the_calendar():
    from app.agents.prompts import knowledge_section, without_visit_times

    pointer = "Site visit days and times: see the visit calendar."
    cases = {  # wordings from real brochures
        "Payment: 10% on booking. Site visits: Every day, 10 am to 6 pm. Office: Pune":
            f"Payment: 10% on booking. {pointer} Office: Pune",
        "Office: Baner. Site Visit Timings: Every day, 10 am to 7 pm. Prices may change.":
            f"Office: Baner. {pointer} Prices may change.",
        "Loans by SBI. | Site visit hours | Every day | 10 am to 7 pm | Sample flat in Tower A.":
            f"Loans by SBI. | {pointer} Sample flat in Tower A.",
        "Q: Site visit timings? A: Site visits are available every day from 10 am to 7 pm. Q: Parking?":
            f"{pointer} Q: Parking?",
    }  # fmt: skip
    for text, expected in cases.items():
        assert without_visit_times(text, "site visit") == expected
    # other mentions of visits stay as they are
    others = ("Book a site visit today and get a free gift!", "Visitor parking. Carry ID during your visit.")
    for text in others:
        assert without_visit_times(text, "site visit") == text

    passage = [{"n": 1, "documentName": "Brochure", "text": "Site visits: Every day, 10 am to 6 pm."}]
    assert "Every day" in knowledge_section("Acme", passage)  # no calendar: the document as it is
    assert "Every day" not in knowledge_section("Acme", passage, "site visit")
