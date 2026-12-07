from fastapi import APIRouter

from app.core.tenancy import TenantScopeDep
from app.schemas.stats import OverviewStats
from app.services.stats import overview_stats

router = APIRouter()


@router.get("/overview", response_model=OverviewStats)
async def get_overview(scope: TenantScopeDep) -> OverviewStats:
    return await overview_stats(scope)
