from datetime import datetime, time
from typing import Literal
from uuid import UUID
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import Field, field_validator, model_validator

from app.calendar.slots import VisitHours
from app.schemas.base import APIModel

BookingStatus = Literal["confirmed", "cancelled", "done", "no_show"]
BookedBy = Literal["ai", "team"]


def _clock(value: str) -> time:
    try:
        hour, minute = (int(part) for part in value.strip().split(":"))
        return time(hour, minute)
    except (ValueError, TypeError):
        raise ValueError("Use a 24-hour time such as 10:00 or 18:30") from None


class VisitHoursSettings(APIModel):
    """When the business can take visits. The AI only offers and books slots inside these hours."""

    days: list[int] = Field(default=[0, 1, 2, 3, 4, 5, 6], description="Open days, 0 = Monday … 6 = Sunday")
    start: str = Field(default="10:00", description="First slot starts, 24-hour")
    end: str = Field(default="19:00", description="Last slot ends by, 24-hour")
    slot_minutes: int = Field(default=60, ge=15, le=240)
    visits_per_slot: int = Field(default=1, ge=1, le=20, description="Visits at the same time")
    notice_hours: int = Field(default=2, ge=0, le=72, description="How far ahead a visit must be booked")
    days_ahead: int = Field(default=14, ge=1, le=60, description="How far ahead visits can be booked")
    timezone: str = "Asia/Kolkata"

    @field_validator("days")
    @classmethod
    def _days(cls, value: list[int]) -> list[int]:
        days = sorted(set(value))
        if not days:
            raise ValueError("Choose at least one day")
        if days[0] < 0 or days[-1] > 6:
            raise ValueError("Days are 0 (Monday) to 6 (Sunday)")
        return days

    @field_validator("start", "end")
    @classmethod
    def _time(cls, value: str) -> str:
        return _clock(value).strftime("%H:%M")

    @field_validator("timezone")
    @classmethod
    def _zone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except (ZoneInfoNotFoundError, ValueError):
            raise ValueError(f"Unknown time zone {value!r}") from None
        return value

    @model_validator(mode="after")
    def _room_for_a_slot(self) -> "VisitHoursSettings":
        start, end = _clock(self.start), _clock(self.end)
        if (end.hour * 60 + end.minute) - (start.hour * 60 + start.minute) < self.slot_minutes:
            raise ValueError("The day must be at least one slot long: check the start and end times")
        return self

    def to_hours(self) -> VisitHours:
        return VisitHours(
            days=tuple(self.days),
            start=_clock(self.start),
            end=_clock(self.end),
            slot_minutes=self.slot_minutes,
            per_slot=self.visits_per_slot,
            notice_minutes=self.notice_hours * 60,
            days_ahead=self.days_ahead,
            timezone=self.timezone,
        )


class VisitHoursUpdate(APIModel):
    days: list[int] | None = None
    start: str | None = None
    end: str | None = None
    slot_minutes: int | None = None
    visits_per_slot: int | None = None
    notice_hours: int | None = None
    days_ahead: int | None = None
    timezone: str | None = None


class BookingOut(APIModel):
    id: UUID
    lead_id: UUID
    lead_name: str | None
    lead_phone: str | None
    conversation_id: UUID | None
    project_id: UUID | None
    project_name: str | None
    starts_at: datetime
    ends_at: datetime
    status: BookingStatus
    booked_by: BookedBy
    note: str | None
    created_at: datetime
    updated_at: datetime


class BookingCreate(APIModel):
    """A visit added by the team, e.g. arranged on a phone call."""

    lead_id: UUID
    slot: str = Field(description='The visit\'s start, local time: "2026-12-13 11:00"')
    project_id: UUID | None = None
    note: str | None = Field(default=None, max_length=500)


class BookingUpdate(APIModel):
    """Move a visit (`slot`), change its status, or its note. Only the fields sent change."""

    slot: str | None = Field(default=None, description='New start, local time: "2026-12-13 11:00"')
    status: BookingStatus | None = None
    note: str | None = Field(default=None, max_length=500)
    project_id: UUID | None = None
    notify_customer: bool = Field(
        default=True, description="Have the AI write to the customer about a new time or a cancellation"
    )


class FreeSlot(APIModel):
    slot: str  # "2026-12-13 11:00"
    label: str  # "Sat 13 Dec, 11:00 am"


class Availability(APIModel):
    hours: str  # "every day, 10:00–19:00"
    slots: list[FreeSlot]


class CalendarStatus(APIModel):
    """The business's Google Calendar connection, for Settings."""

    configured: bool  # the server has a Google OAuth client (GOOGLE_CLIENT_ID / SECRET)
    connected: bool
    account: str | None = None  # the Google account's email
    calendar_id: str | None = None
    last_error: str | None = None  # the latest problem copying visits or reading busy times
    last_synced_at: datetime | None = None


class ConnectUrl(APIModel):
    url: str
