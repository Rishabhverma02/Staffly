"""Google Calendar over its REST API: sign-in (OAuth), events for visits, and the calendar's busy times.

Plain HTTPS calls with httpx, no Google SDK. Tests replace `transport` with a fake Google.
Scopes: `calendar.events` (read and write events) plus `openid email` (to show which account is connected).
"""

import base64
import json
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any
from urllib.parse import quote, urlencode
from zoneinfo import ZoneInfo

import httpx

from app.core.config import get_settings

AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"
REVOKE_URL = "https://oauth2.googleapis.com/revoke"
CALENDAR_API = "https://www.googleapis.com/calendar/v3"
SCOPES = "openid email https://www.googleapis.com/auth/calendar.events"
BOOKING_PROPERTY = "stafflyBookingId"  # marks events Staffly made, so they don't count as busy

transport: httpx.AsyncBaseTransport | None = None  # tests put a fake Google here


class GoogleError(Exception):
    def __init__(self, message: str, status: int | None = None):
        super().__init__(message)
        self.message, self.status = message, status


@dataclass
class Tokens:
    access_token: str
    expires_at: datetime
    refresh_token: str | None = None
    email: str | None = None


def configured() -> bool:
    settings = get_settings()
    return bool(settings.google_client_id and settings.google_client_secret)


def auth_url(state: str) -> str:
    settings = get_settings()
    return f"{AUTH_URL}?" + urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": settings.google_redirect_uri,
            "response_type": "code",
            "scope": SCOPES,
            "access_type": "offline",  # a refresh token, so syncing works without the person
            "prompt": "consent",  # always return a refresh token, also when reconnecting
            "state": state,
        }
    )


def _client() -> httpx.AsyncClient:
    return httpx.AsyncClient(transport=transport, timeout=10)


def _explain(response: httpx.Response) -> GoogleError:
    """A Google error in words the business owner can act on."""
    try:
        body = response.json()
    except ValueError:
        body = {}
    error, code = body.get("error"), response.status_code
    if error == "invalid_grant" or code == 401:
        return GoogleError("Google signed Staffly out of the calendar: connect it again", code)
    if code == 403:
        return GoogleError("Google refused access to the calendar: connect it again and allow access", 403)
    if code == 429:
        return GoogleError("Google Calendar is busy (too many requests): it will be tried again", 429)
    message = error.get("message") if isinstance(error, dict) else body.get("error_description")
    return GoogleError(f"Google Calendar error {code}: {message or 'no details'}", code)


async def _token_request(form: dict[str, str]) -> dict[str, Any]:
    settings = get_settings()
    form = {**form, "client_id": settings.google_client_id, "client_secret": settings.google_client_secret}
    try:
        async with _client() as client:
            response = await client.post(TOKEN_URL, data=form)
    except httpx.HTTPError as error:
        raise GoogleError(f"Couldn't reach Google: {type(error).__name__}") from None
    if response.status_code != 200:
        raise _explain(response)
    return response.json()


def _email_from_id_token(id_token: str | None) -> str | None:
    """The account's email. The ID token comes straight from Google's token endpoint over HTTPS, so its
    signature needn't be checked (Google's guidance for this case)."""
    if not id_token or id_token.count(".") != 2:
        return None
    payload = id_token.split(".")[1]
    try:
        return json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4))).get("email")
    except ValueError:
        return None


def _tokens(data: dict[str, Any], now: datetime) -> Tokens:
    return Tokens(
        access_token=data["access_token"],
        expires_at=now + timedelta(seconds=int(data.get("expires_in", 3600)) - 60),
        refresh_token=data.get("refresh_token"),
        email=_email_from_id_token(data.get("id_token")),
    )


async def exchange_code(code: str, now: datetime) -> Tokens:
    settings = get_settings()
    data = await _token_request(
        {"grant_type": "authorization_code", "code": code, "redirect_uri": settings.google_redirect_uri}
    )
    tokens = _tokens(data, now)
    if not tokens.refresh_token:
        raise GoogleError("Google didn't allow offline access: connect again and allow it")
    return tokens


async def refresh(refresh_token: str, now: datetime) -> Tokens:
    return _tokens(await _token_request({"grant_type": "refresh_token", "refresh_token": refresh_token}), now)


async def revoke(token: str) -> None:
    """Best effort: the connection is removed on our side either way."""
    try:
        async with _client() as client:
            await client.post(REVOKE_URL, params={"token": token})
    except httpx.HTTPError:
        pass


async def _call(method: str, url: str, access_token: str, **kwargs: Any) -> httpx.Response:
    try:
        async with _client() as client:
            return await client.request(
                method, url, headers={"Authorization": f"Bearer {access_token}"}, **kwargs
            )
    except httpx.HTTPError as error:
        raise GoogleError(f"Couldn't reach Google Calendar: {type(error).__name__}") from None


def _events_url(calendar_id: str, event_id: str | None = None) -> str:
    url = f"{CALENDAR_API}/calendars/{quote(calendar_id, safe='')}/events"
    return f"{url}/{quote(event_id, safe='')}" if event_id else url


async def insert_event(access_token: str, calendar_id: str, event: dict[str, Any]) -> str:
    response = await _call("POST", _events_url(calendar_id), access_token, json=event)
    if response.status_code != 200:
        raise _explain(response)
    return response.json()["id"]


async def update_event(access_token: str, calendar_id: str, event_id: str, event: dict[str, Any]) -> bool:
    """Change an event; False if it's gone (someone deleted it in Google), so a new one can be made."""
    response = await _call("PATCH", _events_url(calendar_id, event_id), access_token, json=event)
    if response.status_code in (404, 410):
        return False
    if response.status_code != 200:
        raise _explain(response)
    return response.json().get("status") != "cancelled"


async def delete_event(access_token: str, calendar_id: str, event_id: str) -> None:
    response = await _call("DELETE", _events_url(calendar_id, event_id), access_token)
    if response.status_code not in (200, 204, 404, 410):  # already gone is fine
        raise _explain(response)


def _when(value: dict[str, Any], tz: ZoneInfo) -> datetime:
    if "dateTime" in value:
        return datetime.fromisoformat(value["dateTime"].replace("Z", "+00:00"))
    day = date.fromisoformat(value["date"])  # an all-day event, such as leave or a holiday
    return datetime.combine(day, datetime.min.time(), tzinfo=tz)


async def busy_times(
    access_token: str, calendar_id: str, start: datetime, end: datetime, tz: ZoneInfo
) -> list[tuple[datetime, datetime]]:
    """When the calendar is busy between `start` and `end`: its events, except free ones ("show as
    available"), declined or cancelled ones, and the visits Staffly put there itself."""
    params = {
        "timeMin": start.isoformat(),
        "timeMax": end.isoformat(),
        "singleEvents": "true",  # repeating events as separate occurrences
        "maxResults": "250",
        "fields": "items(status,transparency,start,end,extendedProperties,attendees(self,responseStatus))",
    }
    response = await _call("GET", _events_url(calendar_id), access_token, params=params)
    if response.status_code != 200:
        raise _explain(response)
    busy = []
    for item in response.json().get("items", []):
        if item.get("status") == "cancelled" or item.get("transparency") == "transparent":
            continue
        if BOOKING_PROPERTY in (item.get("extendedProperties") or {}).get("private", {}):
            continue
        if any(a.get("self") and a.get("responseStatus") == "declined" for a in item.get("attendees") or []):
            continue
        if "start" in item and "end" in item:
            busy.append((_when(item["start"], tz), _when(item["end"], tz)))
    return busy
