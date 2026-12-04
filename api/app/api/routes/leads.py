from fastapi import APIRouter

from app.schemas import Lead

router = APIRouter()


@router.get("", response_model=list[Lead])
async def list_leads() -> list[Lead]:
    # TODO(phase 1): query leads for the caller's tenant.
    return []
