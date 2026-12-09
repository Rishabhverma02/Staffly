from fastapi import APIRouter

from app.core.tenancy import CurrentTenant, TenantScopeDep
from app.schemas import Persona, PersonaUpdate, ReplyReviewSettings, TenantOut
from app.schemas.bookings import VisitHoursSettings, VisitHoursUpdate
from app.services import bookings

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


@router.get("/reply-review", response_model=ReplyReviewSettings, summary="Which AI replies wait for approval")
async def reply_review(scope: TenantScopeDep) -> ReplyReviewSettings:
    return ReplyReviewSettings(reply_review=scope.tenant.reply_review)


@router.put(
    "/reply-review",
    response_model=ReplyReviewSettings,
    summary="Change which AI replies wait for approval",
    description="all: every reply; sensitive: discounts, prices or promises not in the documents, "
    "complaints; off: none (discount requests then go to a person).",
)
async def update_reply_review(body: ReplyReviewSettings, scope: TenantScopeDep) -> ReplyReviewSettings:
    scope.tenant.reply_review = body.reply_review
    await scope.session.commit()
    return body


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
