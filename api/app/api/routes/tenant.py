from fastapi import APIRouter

from app.core.config import get_settings
from app.core.tenancy import CurrentTenant, TenantScopeDep
from app.schemas import Persona, PersonaUpdate, TenantOut
from app.schemas.bookings import VisitHoursSettings, VisitHoursUpdate
from app.schemas.whatsapp import WhatsAppSettings, WhatsAppUpdate
from app.services import bookings, whatsapp

router = APIRouter()


@router.get("", response_model=TenantOut, summary="The current business")
async def current_tenant(tenant: CurrentTenant) -> TenantOut:
    return TenantOut.model_validate(tenant)


@router.patch("/persona", response_model=Persona, summary="Change how the AI assistant presents itself")
async def update_persona(body: PersonaUpdate, scope: TenantScopeDep) -> Persona:
    tenant = scope.tenant
    current = Persona.model_validate(tenant.persona or {})
    updated = current.model_copy(update=body.model_dump(exclude_none=True))
    persona = Persona.model_validate(updated.model_dump())  # validate the merged result
    tenant.persona = persona.model_dump()  # snake_case in the database, like every other column
    await scope.session.commit()
    return persona


@router.get("/visit-hours", response_model=VisitHoursSettings, summary="When visits can be booked")
async def visit_hours(scope: TenantScopeDep) -> VisitHoursSettings:
    return bookings.visit_settings(scope.tenant)


@router.patch(
    "/visit-hours",
    response_model=VisitHoursSettings,
    summary="Change when visits can be booked",
    description="Only the fields sent change. Visits already booked stay as they are.",
)
async def update_visit_hours(body: VisitHoursUpdate, scope: TenantScopeDep) -> VisitHoursSettings:
    settings = await bookings.update_visit_hours(scope, body)
    await scope.session.commit()
    return settings


def _whatsapp(scope) -> WhatsAppSettings:
    settings = get_settings()
    number = scope.tenant.whatsapp_phone_number_id
    return WhatsAppSettings(
        phone_number_id=number,
        access_token_set=bool(settings.whatsapp_access_token),
        app_secret_set=bool(settings.whatsapp_app_secret),
        connected=bool(number and settings.whatsapp_access_token),
    )


@router.get("/whatsapp", response_model=WhatsAppSettings, summary="The WhatsApp connection")
async def whatsapp_settings(scope: TenantScopeDep) -> WhatsAppSettings:
    return _whatsapp(scope)


@router.put(
    "/whatsapp",
    response_model=WhatsAppSettings,
    summary="Set the business's WhatsApp number (its Phone number ID from Meta)",
    description="null disconnects: replies then stay in the dashboard. 409 if another business uses it.",
)
async def update_whatsapp(body: WhatsAppUpdate, scope: TenantScopeDep) -> WhatsAppSettings:
    await whatsapp.set_phone_number_id(scope, body.phone_number_id)
    await scope.session.commit()
    return _whatsapp(scope)
