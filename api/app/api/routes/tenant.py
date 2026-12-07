from fastapi import APIRouter

from app.core.tenancy import CurrentTenant
from app.schemas import TenantOut

router = APIRouter()


@router.get("", response_model=TenantOut, summary="The current business")
async def current_tenant(tenant: CurrentTenant) -> TenantOut:
    return TenantOut.model_validate(tenant)
