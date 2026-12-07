from fastapi import APIRouter

from app.core.tenancy import CurrentTenant, TenantScopeDep
from app.schemas import Persona, PersonaUpdate, TenantOut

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
