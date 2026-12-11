"""Keeping a business's Google Calendar in step with its visits.

- Connecting: Settings → Google Calendar sends the owner to Google's sign-in (`connect_url`); Google
  sends them back to `finish_connect`, which stores the tokens encrypted and copies upcoming visits.
- Pushing: every visit booked, moved, cancelled or marked is copied to the calendar (`push`), whoever
  changed it (the AI in a chat or the team).
- Busy times: events in the calendar (a meeting, leave) block the visit slots they overlap (`busy`).

Staffly's own bookings stay the source of truth. Google failing never stops a booking: the problem is
saved on the connection (`last_error`), shown in Settings, and the next change tries again.
"""

import logging
import time
from datetime import UTC, datetime
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy.ext.asyncio import AsyncSession

from app.calendar import google
from app.calendar.google import GoogleError
from app.core.config import get_settings
from app.core.secrets import SecretError, decrypt, encrypt, sign, unsign
from app.core.templates import get_template
from app.core.tenancy import TenantScope
from app.db.models import Booking, CalendarConnection, Lead, Project, Tenant
from app.schemas.bookings import CalendarStatus
from app.services.errors import Invalid, Unavailable

log = logging.getLogger(__name__)

STATE_MAX_AGE = 600  # seconds the owner has to finish Google's sign-in
BUSY_CACHE_SECONDS = 60  # every message loads the calendar: ask Google at most once a minute
_busy_cache: dict[UUID, tuple[float, datetime, datetime, list[tuple[datetime, datetime]]]] = {}


def _now() -> datetime:
    return datetime.now(UTC)


async def get_connection(scope: TenantScope) -> CalendarConnection | None:
    return await scope.session.scalar(scope.select(CalendarConnection))


async def status(scope: TenantScope) -> CalendarStatus:
    connection = await get_connection(scope)
    return CalendarStatus(
        configured=google.configured(),
        connected=connection is not None,
        account=connection.account_email if connection else None,
        calendar_id=connection.calendar_id if connection else None,
        last_error=connection.last_error if connection else None,
        last_synced_at=connection.last_synced_at if connection else None,
    )


# ---- Connecting ------------------------------------------------------------------------------------


def connect_url(scope: TenantScope) -> str:
    """Google's sign-in page. The signed `state` says which business is connecting, and expires."""
    if not google.configured():
        raise Unavailable(
            "Google Calendar isn't set up: add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to api/.env "
            "and restart the API (see docs/GETTING_STARTED.md)"
        )
    return google.auth_url(sign({"tenant": str(scope.tenant_id)}, max_age=STATE_MAX_AGE))


async def finish_connect(session: AsyncSession, code: str, state: str) -> int:
    """Google sent the owner back with a code: save the connection and copy upcoming visits.
    Returns how many visits were copied. Raises Invalid with a reason the owner can act on."""
    try:
        tenant_id = UUID(unsign(state)["tenant"])
    except (SecretError, KeyError, ValueError) as error:
        raise Invalid(str(error) if isinstance(error, SecretError) else "The link isn't valid") from None
    tenant = await session.get(Tenant, tenant_id)
    if tenant is None or not tenant.is_active:
        raise Invalid("The link isn't valid")
    scope = TenantScope(session, tenant)
    try:
        tokens = await google.exchange_code(code, _now())
    except GoogleError as error:
        raise Invalid(error.message) from None

    connection = await get_connection(scope) or scope.add(CalendarConnection(refresh_token=""))
    connection.refresh_token = encrypt(tokens.refresh_token or "")
    connection.access_token = encrypt(tokens.access_token)
    connection.token_expires_at = tokens.expires_at
    connection.account_email = tokens.email
    connection.calendar_id = "primary"
    connection.last_error = None
    await session.flush()
    return await sync_upcoming(scope)


async def disconnect(scope: TenantScope) -> None:
    connection = await get_connection(scope)
    if connection is None:
        return
    try:
        await google.revoke(decrypt(connection.refresh_token))
    except SecretError:
        pass  # can't read it any more: nothing to revoke
    _busy_cache.pop(connection.id, None)
    await scope.session.delete(connection)
    await scope.session.flush()


async def _access_token(connection: CalendarConnection) -> str:
    """A working access token, refreshed when it has expired (they last an hour)."""
    now = _now()
    try:
        if connection.access_token and connection.token_expires_at and connection.token_expires_at > now:
            return decrypt(connection.access_token)
        tokens = await google.refresh(decrypt(connection.refresh_token), now)
    except SecretError:
        raise GoogleError(
            "The saved Google sign-in can't be read (the encryption key changed): connect again"
        ) from None
    connection.access_token = encrypt(tokens.access_token)
    connection.token_expires_at = tokens.expires_at
    return tokens.access_token


def _failed(connection: CalendarConnection, error: GoogleError, doing: str) -> None:
    connection.last_error = f"{doing}: {error.message}"[:300]
    log.warning("Google Calendar %s failed for tenant %s: %s", doing, connection.tenant_id, error.message)


# ---- Visits to Google ------------------------------------------------------------------------------

_STATUS_PREFIX = {"done": "Done: ", "no_show": "No-show: "}


async def _event(scope: TenantScope, booking: Booking, timezone: str) -> dict:
    lead = await scope.get(Lead, booking.lead_id)
    project = await scope.get(Project, booking.project_id) if booking.project_id else None
    noun = get_template(scope.tenant.template_id).booking_noun
    local = ZoneInfo(timezone)
    who = (lead.name if lead else None) or "Customer"
    summary = f"{_STATUS_PREFIX.get(booking.status, '')}{noun.capitalize()}: {who}"
    if project:
        summary += f" · {project.name}"
    lines = [
        f"Phone: {lead.phone}" if lead and lead.phone else None,
        f"Project: {project.name}" if project else None,
        f"Note: {booking.note}" if booking.note else None,
        "Booked by the AI in a chat" if booking.booked_by == "ai" else "Booked by the team",
        f"Change or cancel it in Staffly, not here: {get_settings().web_url}/dashboard/visits",
    ]
    return {
        "summary": summary[:200],
        "description": "\n".join(line for line in lines if line),
        # In the business's own time ("15:00+05:30"): the same moment, but readable in the event.
        "start": {"dateTime": booking.starts_at.astimezone(local).isoformat(), "timeZone": timezone},
        "end": {"dateTime": booking.ends_at.astimezone(local).isoformat(), "timeZone": timezone},
        "extendedProperties": {"private": {google.BOOKING_PROPERTY: str(booking.id)}},
    }


async def push(scope: TenantScope, booking: Booking, *, timezone: str) -> None:
    """Copy one visit's current state to the calendar. Never raises: problems go to `last_error`."""
    connection = await get_connection(scope)
    if connection is None:
        return
    try:
        token = await _access_token(connection)
        calendar = connection.calendar_id
        if booking.status == "cancelled":
            if booking.external_event_id:
                await google.delete_event(token, calendar, booking.external_event_id)
                booking.external_event_id = None
        else:
            event = await _event(scope, booking, timezone)
            updated = booking.external_event_id and await google.update_event(
                token, calendar, booking.external_event_id, event
            )
            if not updated:  # new, or deleted in Google meanwhile: make it again
                booking.external_event_id = await google.insert_event(token, calendar, event)
        connection.last_error = None
        connection.last_synced_at = _now()
    except GoogleError as error:
        _failed(connection, error, "Copying a visit")
    await scope.session.flush()


async def sync_upcoming(scope: TenantScope) -> int:
    """Copy every upcoming confirmed visit (right after connecting). Returns how many were copied."""
    from app.services.bookings import visit_settings  # bookings imports this module

    timezone = visit_settings(scope.tenant).timezone
    upcoming = await scope.session.scalars(
        scope.select(Booking).where(Booking.status == "confirmed", Booking.starts_at >= _now())
    )
    count = 0
    for booking in upcoming:
        await push(scope, booking, timezone=timezone)
        count += booking.external_event_id is not None
    return count


# ---- Busy times from Google ------------------------------------------------------------------------


async def busy(
    scope: TenantScope, start: datetime, end: datetime, tz: ZoneInfo
) -> list[tuple[datetime, datetime]]:
    """When the business's calendar is busy between `start` and `end`; empty if it isn't connected or
    Google can't be reached (visits are still checked against Staffly's own bookings)."""
    connection = await get_connection(scope)
    if connection is None:
        return []
    cached = _busy_cache.get(connection.id)
    fresh = cached and time.monotonic() - cached[0] < BUSY_CACHE_SECONDS
    if cached and fresh and cached[1] <= start and end <= cached[2]:
        return cached[3]
    try:
        token = await _access_token(connection)
        times = await google.busy_times(token, connection.calendar_id, start, end, tz)
    except GoogleError as error:
        _failed(connection, error, "Reading busy times")
        await scope.session.flush()
        return []
    _busy_cache[connection.id] = (time.monotonic(), start, end, times)
    if connection.last_error and connection.last_error.startswith("Reading busy times"):
        connection.last_error = None
    await scope.session.flush()
    return times
