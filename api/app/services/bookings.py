"""Visits (bookings): the business's visit hours, free slots, and booking, moving or cancelling a visit.

The AI may only book a free slot inside the visit hours (`strict`). The team may book any future time,
for example a visit arranged on the phone outside the usual hours.
"""

from datetime import UTC, datetime, timedelta
from typing import Any, Literal
from uuid import UUID

from pydantic import ValidationError
from sqlalchemy import select

from app.calendar.slots import (
    VisitHours,
    describe_free_slots,
    describe_hours,
    free_slots,
    is_valid_slot,
    parse_slot_key,
    slot_key,
    when_label,
)
from app.core.templates import get_template
from app.core.tenancy import TenantScope
from app.db.models import Booking, Lead, Project, Tenant
from app.schemas.bookings import (
    Availability,
    BookingCreate,
    BookingOut,
    BookingUpdate,
    FreeSlot,
    VisitHoursSettings,
    VisitHoursUpdate,
)
from app.services import calendar_sync
from app.services.errors import Conflict, Invalid, NotFound

Change = Literal["moved", "cancelled"]
_BEFORE_VISIT = {"new", "qualified"}  # stages a booked visit moves a lead on from


def now() -> datetime:
    """The current time; tests replace this to get a fixed calendar."""
    return datetime.now(UTC)


# ---- Visit hours -----------------------------------------------------------------------------------


def visit_settings(tenant: Tenant) -> VisitHoursSettings:
    """The business's visit hours: what it set, over its industry template's defaults."""
    defaults = get_template(tenant.template_id).visit_hours
    return VisitHoursSettings.model_validate({**defaults.model_dump(), **(tenant.visit_hours or {})})


async def update_visit_hours(scope: TenantScope, body: VisitHoursUpdate) -> VisitHoursSettings:
    current = visit_settings(scope.tenant)
    merged = {**current.model_dump(), **body.model_dump(by_alias=False, exclude_none=True)}
    try:
        settings = VisitHoursSettings.model_validate(merged)  # validate the result as a whole
    except ValidationError as error:
        raise Invalid(error.errors()[0]["msg"].removeprefix("Value error, ")) from None
    scope.tenant.visit_hours = settings.model_dump()
    await scope.session.flush()
    return settings


# ---- Free slots ------------------------------------------------------------------------------------


async def _booked_starts(scope: TenantScope, hours: VisitHours, at: datetime, exclude: UUID | None) -> list:
    query = scope.select(Booking, Booking.starts_at).where(
        Booking.status == "confirmed",
        Booking.starts_at >= at - timedelta(days=1),
        Booking.starts_at <= at + timedelta(days=hours.days_ahead + 1),
    )
    if exclude is not None:
        query = query.where(Booking.id != exclude)
    return list(await scope.session.scalars(query))


async def free(scope: TenantScope, *, exclude: UUID | None = None) -> tuple[VisitHours, list[datetime]]:
    """The visit hours and the slots still free: not full, and not busy in the business's Google
    Calendar if one is connected. `exclude`: a visit being moved doesn't block itself."""
    hours = visit_settings(scope.tenant).to_hours()
    at = now()
    busy = await calendar_sync.busy(scope, at, at + timedelta(days=hours.days_ahead + 1), hours.tz)
    return hours, free_slots(hours, await _booked_starts(scope, hours, at, exclude), at, busy)


async def availability(scope: TenantScope) -> Availability:
    hours, slots = await free(scope)
    at = now()
    return Availability(
        hours=describe_hours(hours),
        slots=[FreeSlot(slot=slot_key(s, hours), label=when_label(s, hours, at)) for s in slots],
    )


async def upcoming_for_lead(scope: TenantScope, lead_id: UUID) -> Booking | None:
    return await scope.session.scalar(
        scope.select(Booking)
        .where(Booking.lead_id == lead_id, Booking.status == "confirmed", Booking.starts_at >= now())
        .order_by(Booking.starts_at)
        .limit(1)
    )


async def calendar_view(scope: TenantScope, lead_id: UUID) -> dict[str, Any]:
    """What the agents are told: the free slots and the customer's upcoming visit, if any."""
    upcoming = await upcoming_for_lead(scope, lead_id)
    hours, slots = await free(scope)
    at = now()
    project = await scope.get(Project, upcoming.project_id) if upcoming and upcoming.project_id else None
    local = at.astimezone(hours.tz)
    return {
        "now": f"{when_label(at, hours, at).split(' (')[0]} {local.year}, {local.strftime('%H:%M')}",
        "timezone": hours.timezone,
        "hours": describe_hours(hours),
        "slotMinutes": hours.slot_minutes,
        "slots": describe_free_slots(slots, hours, at),
        "slotKeys": [slot_key(s, hours) for s in slots],
        "upcoming": {
            "slot": slot_key(upcoming.starts_at, hours),
            "label": when_label(upcoming.starts_at, hours, at),
            "project": project.name if project else None,
        }
        if upcoming
        else None,
    }


# ---- Booking ---------------------------------------------------------------------------------------


async def _start(
    scope: TenantScope, slot: str, *, strict: bool, exclude: UUID | None
) -> tuple[datetime, int]:
    """Check a requested start: a free slot inside visit hours for the AI, any future time for the team."""
    hours, free_slots_now = await free(scope, exclude=exclude)
    start = parse_slot_key(slot, hours)
    if start is None:
        raise Invalid('Give the time as "YYYY-MM-DD HH:MM", e.g. "2026-12-13 11:00"')
    if start <= now():
        raise Invalid("That time has already passed")
    if strict:
        if not is_valid_slot(hours, start):
            raise Invalid(f"{slot} isn't one of the visit slots ({describe_hours(hours)})")
        if start not in free_slots_now:
            raise Conflict(f"{slot} is no longer free")
    return start, hours.slot_minutes


async def _project_id(scope: TenantScope, project_id: UUID | None) -> UUID | None:
    if project_id is not None and await scope.get(Project, project_id) is None:
        raise NotFound("Project not found")
    return project_id


def _visit_booked(lead: Lead) -> None:
    if lead.stage in _BEFORE_VISIT:
        lead.stage = "visit_booked"


async def book(
    scope: TenantScope,
    lead: Lead,
    slot: str,
    *,
    by: Literal["ai", "team"],
    conversation_id: UUID | None = None,
    project_id: UUID | None = None,
    note: str | None = None,
) -> Booking:
    start, minutes = await _start(scope, slot, strict=by == "ai", exclude=None)
    booking = scope.add(
        Booking(
            lead_id=lead.id,
            conversation_id=conversation_id,
            project_id=await _project_id(scope, project_id),
            starts_at=start,
            ends_at=start + timedelta(minutes=minutes),
            status="confirmed",
            booked_by=by,
            note=note,
        )
    )
    _visit_booked(lead)
    await scope.session.flush()
    await scope.session.refresh(booking)
    await _push(scope, booking)
    return booking


async def move(scope: TenantScope, booking: Booking, slot: str, *, by: Literal["ai", "team"]) -> Booking:
    if booking.status != "confirmed":
        raise Invalid("Only a confirmed visit can be moved")
    start, minutes = await _start(scope, slot, strict=by == "ai", exclude=booking.id)
    booking.starts_at, booking.ends_at = start, start + timedelta(minutes=minutes)
    booking.updated_at = now()
    await scope.session.flush()
    await scope.session.refresh(booking)
    await _push(scope, booking)
    return booking


async def cancel(scope: TenantScope, booking: Booking) -> Booking:
    booking.status = "cancelled"
    booking.updated_at = now()
    await scope.session.flush()
    await scope.session.refresh(booking)
    await _push(scope, booking)
    return booking


async def _push(scope: TenantScope, booking: Booking) -> None:
    """Copy the visit to the business's Google Calendar, if connected. Never fails the booking."""
    await calendar_sync.push(scope, booking, timezone=visit_settings(scope.tenant).timezone)


# ---- For the dashboard -----------------------------------------------------------------------------


async def get_booking(scope: TenantScope, booking_id: UUID) -> Booking:
    booking = await scope.get(Booking, booking_id)
    if booking is None:
        raise NotFound("Visit not found")
    return booking


async def to_out(scope: TenantScope, bookings: list[Booking]) -> list[BookingOut]:
    """Bookings with the lead's name and phone and the project's name, for the dashboard."""
    lead_ids = {b.lead_id for b in bookings}
    project_ids = {b.project_id for b in bookings if b.project_id}
    leads = {
        row.id: row
        for row in await scope.session.execute(
            select(Lead.id, Lead.name, Lead.phone).where(Lead.id.in_(lead_ids))
        )
    }
    projects = dict(
        (
            await scope.session.execute(select(Project.id, Project.name).where(Project.id.in_(project_ids)))
        ).all()
    )
    return [
        BookingOut(
            id=b.id,
            lead_id=b.lead_id,
            lead_name=leads[b.lead_id].name if b.lead_id in leads else None,
            lead_phone=leads[b.lead_id].phone if b.lead_id in leads else None,
            conversation_id=b.conversation_id,
            project_id=b.project_id,
            project_name=projects.get(b.project_id),
            starts_at=b.starts_at,
            ends_at=b.ends_at,
            status=b.status,
            booked_by=b.booked_by,
            note=b.note,
            created_at=b.created_at,
            updated_at=b.updated_at,
        )
        for b in bookings
    ]


async def list_bookings(
    scope: TenantScope, *, upcoming: bool = True, status: str | None = None, limit: int = 200
) -> list[BookingOut]:
    """Upcoming visits soonest first, or past ones latest first."""
    cutoff = now() - timedelta(hours=12)  # today's earlier visits stay in "upcoming" to mark done
    query = scope.select(Booking)
    if upcoming:
        query = query.where(Booking.starts_at >= cutoff).order_by(Booking.starts_at)
    else:
        query = query.where(Booking.starts_at < cutoff).order_by(Booking.starts_at.desc())
    if status:
        query = query.where(Booking.status == status)
    return await to_out(scope, list(await scope.session.scalars(query.limit(limit))))


async def create_by_team(scope: TenantScope, body: BookingCreate) -> Booking:
    lead = await scope.get(Lead, body.lead_id)
    if lead is None:
        raise NotFound("Lead not found")
    return await book(scope, lead, body.slot, by="team", project_id=body.project_id, note=body.note)


async def update_by_team(
    scope: TenantScope, booking_id: UUID, body: BookingUpdate
) -> tuple[Booking, Change | None, datetime]:
    """Apply the team's change. Returns the visit, what the customer should hear about (if anything)
    and the visit's time before the change."""
    booking = await get_booking(scope, booking_id)
    before = booking.starts_at
    change: Change | None = None
    fields = body.model_fields_set
    if "note" in fields:
        booking.note = body.note
    if "project_id" in fields:
        booking.project_id = await _project_id(scope, body.project_id)
    if body.slot is not None:
        old = booking.starts_at
        await move(scope, booking, body.slot, by="team")
        change = "moved" if booking.starts_at != old else None
    if body.status is not None and body.status != booking.status:
        if body.status == "cancelled":
            change = "cancelled"
        elif body.status == "confirmed" and booking.starts_at <= now():
            raise Invalid("That visit's time has passed: move it to a new time instead")
        booking.status = body.status
    booking.updated_at = now()
    await scope.session.flush()
    await scope.session.refresh(booking)
    if fields & {"status", "note", "project_id"}:  # a new time was already copied by move()
        await _push(scope, booking)
    return booking, change, before
