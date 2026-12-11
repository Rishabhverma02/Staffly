"""Connecting outside services. For now: the business's Google Calendar (services/calendar_sync.py)."""

from typing import Annotated
from urllib.parse import urlencode

from fastapi import APIRouter, Query, status
from fastapi.responses import RedirectResponse

from app.core.config import get_settings
from app.core.tenancy import TenantScopeDep
from app.db.session import SessionDep
from app.schemas.bookings import CalendarStatus, ConnectUrl
from app.services import calendar_sync
from app.services.errors import Invalid

router = APIRouter()


@router.get("/google", response_model=CalendarStatus, summary="The Google Calendar connection")
async def google_status(scope: TenantScopeDep) -> CalendarStatus:
    return await calendar_sync.status(scope)


@router.post("/google/connect", response_model=ConnectUrl, summary="Start connecting Google Calendar")
async def google_connect(scope: TenantScopeDep) -> ConnectUrl:
    """The Google sign-in page to send the owner to. Google sends them back to the callback below."""
    return ConnectUrl(url=calendar_sync.connect_url(scope))


@router.get(
    "/google/callback",
    summary="Where Google sends the owner back to (not called directly)",
    response_class=RedirectResponse,
    status_code=status.HTTP_303_SEE_OTHER,
)
async def google_callback(
    session: SessionDep,
    state: str = "",
    code: Annotated[str | None, Query()] = None,
    error: Annotated[str | None, Query()] = None,
) -> RedirectResponse:
    """No business header here: the browser comes from Google. The signed `state` says which business
    it is. Always ends on the dashboard's Settings page, with the outcome in the address."""
    if error or not code:
        reason = "You cancelled the Google sign-in" if error == "access_denied" else "Google didn't connect"
        outcome = {"calendar": "error", "reason": reason}
    else:
        try:
            copied = await calendar_sync.finish_connect(session, code, state)
            await session.commit()
            outcome = {"calendar": "connected", "copied": str(copied)}
        except Invalid as problem:  # raised before anything is saved
            outcome = {"calendar": "error", "reason": problem.detail}
    return RedirectResponse(
        f"{get_settings().web_url}/dashboard/settings?{urlencode(outcome)}#calendar",
        status.HTTP_303_SEE_OTHER,
    )


@router.delete("/google", status_code=status.HTTP_204_NO_CONTENT, summary="Disconnect Google Calendar")
async def google_disconnect(scope: TenantScopeDep) -> None:
    """Visits stay in Staffly; events already in the calendar stay there too."""
    await calendar_sync.disconnect(scope)
    await scope.session.commit()
