"""Google Calendar sync, against a fake Google (no network): connecting, copying visits, busy times."""

import base64
import json
from datetime import UTC, datetime, timedelta
from urllib.parse import parse_qs, urlparse
from zoneinfo import ZoneInfo

import httpx
import pytest
from sqlalchemy import select

from app.calendar import google
from app.calendar.slots import VisitHours, free_slots
from app.core.config import get_settings
from app.core.secrets import SecretError, decrypt, encrypt, sign, unsign
from app.core.tenancy import TenantScope
from app.db.models import CalendarConnection, Lead
from app.services import bookings, calendar_sync

IST = ZoneInfo("Asia/Kolkata")
NOW = datetime(2026, 12, 8, 4, 30, tzinfo=UTC)  # Tue 8 Dec 2026, 10:00 in India


class FakeGoogle:
    """Just enough of Google's OAuth and Calendar APIs, kept in memory."""

    def __init__(self):
        self.events: dict[str, dict] = {}
        self.busy: list[dict] = []  # other events in the calendar
        self.fail: int | None = None  # answer every Calendar call with this status
        self.calls: list[str] = []
        self.revoked: list[str] = []
        self.refreshes = 0
        self._next = 0

    def handler(self, request: httpx.Request) -> httpx.Response:
        url = request.url
        self.calls.append(f"{request.method} {url.path}")
        if url.host == "oauth2.googleapis.com" and url.path == "/token":
            form = parse_qs(request.content.decode())
            if form["grant_type"] == ["authorization_code"]:
                if form["code"] != ["good-code"]:
                    return httpx.Response(400, json={"error": "invalid_grant"})
                claims = base64.urlsafe_b64encode(json.dumps({"email": "owner@sharma.in"}).encode()).decode()
                return httpx.Response(200, json={
                    "access_token": "access-1", "expires_in": 3599, "refresh_token": "refresh-1",
                    "id_token": f"x.{claims.rstrip('=')}.y",
                })  # fmt: skip
            self.refreshes += 1
            return httpx.Response(200, json={"access_token": f"access-r{self.refreshes}", "expires_in": 3599})
        if url.path == "/revoke":
            self.revoked.append(url.params["token"])
            return httpx.Response(200)
        assert request.headers["Authorization"].startswith("Bearer access-")
        if self.fail:
            return httpx.Response(self.fail, json={"error": {"message": "backend error"}})
        base = "/calendar/v3/calendars/primary/events"
        if request.method == "GET" and url.path == base:
            return httpx.Response(200, json={"items": [*self.busy, *self.events.values()]})
        if request.method == "POST" and url.path == base:
            self._next += 1
            event = {**json.loads(request.content), "id": f"ev{self._next}", "status": "confirmed"}
            self.events[event["id"]] = event
            return httpx.Response(200, json=event)
        event_id = url.path.rsplit("/", 1)[1]
        if event_id not in self.events:
            return httpx.Response(404, json={"error": {"message": "Not Found"}})
        if request.method == "PATCH":
            self.events[event_id].update(json.loads(request.content))
            return httpx.Response(200, json=self.events[event_id])
        del self.events[event_id]  # DELETE
        return httpx.Response(204)


@pytest.fixture(autouse=True)
def fake_google(monkeypatch):
    fake = FakeGoogle()
    monkeypatch.setattr(google, "transport", httpx.MockTransport(fake.handler))
    monkeypatch.setattr(bookings, "now", lambda: NOW)
    monkeypatch.setattr(calendar_sync, "_now", lambda: NOW)
    settings = get_settings()
    monkeypatch.setattr(settings, "google_client_id", "client-1")
    monkeypatch.setattr(settings, "google_client_secret", "secret-1")
    return fake


@pytest.fixture
def scope(db_session, tenant):
    return TenantScope(db_session, tenant)


async def connected(scope, *, expires=NOW + timedelta(hours=1)):
    connection = scope.add(
        CalendarConnection(
            refresh_token=encrypt("refresh-1"),
            access_token=encrypt("access-1"),
            token_expires_at=expires,
            account_email="owner@sharma.in",
        )
    )
    await scope.session.flush()
    return connection


async def a_lead(scope):
    lead = scope.add(Lead(name="Rohan Mehta", phone="+919800000031", source="s"))
    await scope.session.flush()
    return lead


# ---- Secrets ---------------------------------------------------------------------------------------


def test_tokens_are_stored_encrypted_and_links_are_signed():
    stored = encrypt("refresh-1")
    assert "refresh-1" not in stored and decrypt(stored) == "refresh-1"

    state = sign({"tenant": "t1"}, max_age=60)
    assert unsign(state) == {"tenant": "t1"}
    body, mac = state.split(".")
    with pytest.raises(SecretError, match="isn't valid"):
        unsign(f"{body}x.{mac}")  # changed
    with pytest.raises(SecretError, match="expired"):
        unsign(sign({"tenant": "t1"}, max_age=-1))


def test_busy_times_block_the_slots_they_overlap():
    hours = VisitHours(per_slot=3)
    day = datetime(2026, 12, 9, tzinfo=IST)
    busy = [(day.replace(hour=11, minute=30), day.replace(hour=12, minute=15))]
    slots = [s.hour for s in free_slots(hours, [], NOW, busy) if s.date() == day.date()]
    assert slots == [10, 13, 14, 15, 16, 17, 18]  # 11:00 and 12:00 overlap, even with room for 3


# ---- Connecting ------------------------------------------------------------------------------------


async def test_connecting_stores_the_account_and_copies_upcoming_visits(
    client, headers, db_session, tenant, fake_google
):
    scope = TenantScope(db_session, tenant)
    lead = await a_lead(scope)
    await bookings.book(scope, lead, "2026-12-09 11:00", by="ai")
    assert fake_google.calls == []  # not connected yet: nothing goes to Google

    response = await client.post("/v1/integrations/google/connect", headers=headers)
    url = urlparse(response.json()["url"])
    query = parse_qs(url.query)
    assert url.netloc == "accounts.google.com"
    assert query["client_id"] == ["client-1"] and query["access_type"] == ["offline"]
    assert "calendar.events" in query["scope"][0]

    back = await client.get(
        "/v1/integrations/google/callback", params={"code": "good-code", "state": query["state"][0]}
    )
    assert back.status_code == 303
    assert back.headers["location"] == "http://localhost:3000/dashboard/settings?calendar=connected&copied=1#calendar"

    status = (await client.get("/v1/integrations/google", headers=headers)).json()
    assert status == {
        "configured": True, "connected": True, "account": "owner@sharma.in", "calendarId": "primary",
        "lastError": None, "lastSyncedAt": NOW.isoformat().replace("+00:00", "Z"),
    }  # fmt: skip
    connection = await db_session.scalar(select(CalendarConnection))
    assert connection.refresh_token != "refresh-1" and decrypt(connection.refresh_token) == "refresh-1"
    (event,) = fake_google.events.values()
    assert event["summary"] == "Site visit: Rohan Mehta"
    assert event["start"] == {"dateTime": "2026-12-09T11:00:00+05:30", "timeZone": "Asia/Kolkata"}
    assert "Phone: +919800000031" in event["description"]


async def test_a_bad_or_refused_sign_in_comes_back_with_the_reason(client, headers):
    state = (await client.post("/v1/integrations/google/connect", headers=headers)).json()["url"]
    state = parse_qs(urlparse(state).query)["state"][0]
    cases = [
        ({"error": "access_denied", "state": state}, "You+cancelled+the+Google+sign-in"),
        ({"code": "good-code", "state": state + "x"}, "The+link+isn%27t+valid"),
        ({"code": "bad-code", "state": state}, "Google+signed+Staffly+out"),
    ]
    for params, reason in cases:
        location = (await client.get("/v1/integrations/google/callback", params=params)).headers["location"]
        assert "calendar=error" in location and reason in location
    status = (await client.get("/v1/integrations/google", headers=headers)).json()
    assert status["connected"] is False


async def test_without_a_google_client_connecting_explains_the_setup(client, headers, monkeypatch):
    monkeypatch.setattr(get_settings(), "google_client_id", "")
    response = await client.post("/v1/integrations/google/connect", headers=headers)
    assert response.status_code == 503
    assert "GOOGLE_CLIENT_ID" in response.json()["detail"]
    assert (await client.get("/v1/integrations/google", headers=headers)).json()["configured"] is False


async def test_disconnecting_revokes_access(client, headers, db_session, tenant, other_tenant, fake_google):
    await connected(TenantScope(db_session, tenant))
    other = {**headers, "X-Tenant-ID": str(other_tenant.id)}
    assert (await client.get("/v1/integrations/google", headers=other)).json()["connected"] is False

    assert (await client.delete("/v1/integrations/google", headers=headers)).status_code == 204
    assert fake_google.revoked == ["refresh-1"]
    assert (await client.get("/v1/integrations/google", headers=headers)).json()["connected"] is False


# ---- Visits to Google ------------------------------------------------------------------------------


async def test_booking_moving_and_cancelling_keep_the_calendar_in_step(scope, fake_google):
    await connected(scope)
    lead = await a_lead(scope)

    visit = await bookings.book(scope, lead, "2026-12-09 11:00", by="ai")
    event = fake_google.events[visit.external_event_id]
    assert event["extendedProperties"]["private"]["stafflyBookingId"] == str(visit.id)
    assert "Booked by the AI in a chat" in event["description"]

    await bookings.move(scope, visit, "2026-12-10 16:00", by="team")
    assert fake_google.events[visit.external_event_id]["start"]["dateTime"] == "2026-12-10T16:00:00+05:30"

    await bookings.cancel(scope, visit)
    assert fake_google.events == {} and visit.external_event_id is None


async def test_an_event_deleted_in_google_is_made_again(scope, fake_google):
    await connected(scope)
    visit = await bookings.book(scope, await a_lead(scope), "2026-12-09 11:00", by="ai")
    fake_google.events.clear()  # someone deleted it in Google

    await bookings.move(scope, visit, "2026-12-09 12:00", by="team")
    assert list(fake_google.events) == [visit.external_event_id]


async def test_google_failing_never_stops_a_booking(scope, fake_google):
    connection = await connected(scope)
    fake_google.fail = 500

    visit = await bookings.book(scope, await a_lead(scope), "2026-12-09 11:00", by="ai")
    assert visit.status == "confirmed" and visit.external_event_id is None
    assert connection.last_error == "Copying a visit: Google Calendar error 500: backend error"

    fake_google.fail = None
    await bookings.move(scope, visit, "2026-12-09 12:00", by="team")  # the next change catches up
    assert visit.external_event_id in fake_google.events and connection.last_error is None


async def test_an_expired_access_token_is_refreshed(scope, fake_google):
    connection = await connected(scope, expires=NOW - timedelta(minutes=1))
    await bookings.book(scope, await a_lead(scope), "2026-12-09 11:00", by="ai")
    assert fake_google.refreshes == 1
    assert decrypt(connection.access_token) == "access-r1"


# ---- Busy times from Google ------------------------------------------------------------------------


async def test_busy_times_in_google_are_not_offered(scope, fake_google):
    await connected(scope)
    await bookings.book(scope, await a_lead(scope), "2026-12-09 15:00", by="ai")  # Staffly's own event
    fake_google.busy = [
        {"start": {"dateTime": "2026-12-09T11:00:00+05:30"},
         "end": {"dateTime": "2026-12-09T12:30:00+05:30"}},
        {"start": {"dateTime": "2026-12-09T17:00:00+05:30"}, "end": {"dateTime": "2026-12-09T18:00:00+05:30"},
         "transparency": "transparent"},  # "show as available"
        {"start": {"date": "2026-12-10"}, "end": {"date": "2026-12-11"}},  # a day of leave
    ]  # fmt: skip
    calendar_sync._busy_cache.clear()

    hours, slots = await bookings.free(scope)
    tomorrow = [s.astimezone(IST).hour for s in slots if s.astimezone(IST).day == 9]
    assert tomorrow == [10, 13, 14, 16, 17, 18]  # 11 and 12 busy; 15 is our own visit (1 per slot)
    assert not [s for s in slots if s.astimezone(IST).day == 10]

    with pytest.raises(Exception, match="no longer free|isn't one"):
        await bookings.book(scope, await a_lead_with(scope, "+919800000032"), "2026-12-09 11:00", by="ai")


async def a_lead_with(scope, phone):
    lead = scope.add(Lead(name="Asha", phone=phone, source="s"))
    await scope.session.flush()
    return lead


async def test_if_google_cant_be_read_the_slots_still_work(scope, fake_google):
    connection = await connected(scope)
    fake_google.fail = 403
    hours, slots = await bookings.free(scope)
    assert slots  # Staffly's own bookings still decide
    assert connection.last_error.startswith("Reading busy times: Google refused access")
