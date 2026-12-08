from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Query, status

from app.core.tenancy import TenantScopeDep
from app.schemas.bookings import Availability, BookingCreate, BookingOut, BookingStatus, BookingUpdate
from app.services import bookings as service
from app.services.visit_notices import tell_customer

router = APIRouter()


@router.get("", response_model=list[BookingOut], summary="Visits, upcoming (soonest first) or past")
async def list_bookings(
    scope: TenantScopeDep,
    when: Literal["upcoming", "past"] = "upcoming",
    status_filter: Annotated[BookingStatus | None, Query(alias="status")] = None,
) -> list[BookingOut]:
    return await service.list_bookings(scope, upcoming=when == "upcoming", status=status_filter)


@router.get("/availability", response_model=Availability, summary="Visit hours and the free slots")
async def availability(scope: TenantScopeDep) -> Availability:
    return await service.availability(scope)


@router.post(
    "",
    response_model=BookingOut,
    status_code=status.HTTP_201_CREATED,
    summary="Add a visit",
    description="For a visit arranged outside the chat, e.g. on a call. The team may book any future time.",
)
async def create_booking(scope: TenantScopeDep, body: BookingCreate) -> BookingOut:
    booking = await service.create_by_team(scope, body)
    [out] = await service.to_out(scope, [booking])
    await scope.session.commit()
    return out


@router.patch(
    "/{booking_id}",
    response_model=BookingOut,
    summary="Move, cancel or update a visit",
    description="Only the fields sent change. When a visit is moved or cancelled and `notifyCustomer` is "
    "true, the AI writes to the customer in their chat about it.",
)
async def update_booking(scope: TenantScopeDep, booking_id: UUID, body: BookingUpdate) -> BookingOut:
    booking, change, before = await service.update_by_team(scope, booking_id, body)
    if change and body.notify_customer:
        await tell_customer(scope, booking, change, old_start=before)
    [out] = await service.to_out(scope, [booking])
    await scope.session.commit()
    return out
