from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, Response, status

from app.core.tenancy import TenantScopeDep
from app.schemas import LeadCreate, LeadOut, LeadScore, LeadStage, LeadUpdate, Page
from app.services import leads as service

router = APIRouter()


@router.get("", response_model=Page[LeadOut], summary="List leads")
async def list_leads(
    scope: TenantScopeDep,
    stage: LeadStage | None = None,
    score: LeadScore | None = None,
    q: Annotated[str | None, Query(max_length=100, description="Search name, phone or email")] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Page[LeadOut]:
    rows, total = await service.list_leads(scope, stage=stage, score=score, q=q, limit=limit, offset=offset)
    return Page(items=[LeadOut.model_validate(r) for r in rows], total=total, limit=limit, offset=offset)


@router.post("", response_model=LeadOut, status_code=status.HTTP_201_CREATED, summary="Create a lead")
async def create_lead(scope: TenantScopeDep, body: LeadCreate) -> LeadOut:
    lead = await service.create_lead(scope, body)
    await scope.session.commit()
    await scope.session.refresh(lead)
    return LeadOut.model_validate(lead)


@router.get("/{lead_id}", response_model=LeadOut, summary="Get a lead")
async def get_lead(scope: TenantScopeDep, lead_id: UUID) -> LeadOut:
    return LeadOut.model_validate(await service.get_lead(scope, lead_id))


@router.patch("/{lead_id}", response_model=LeadOut, summary="Update a lead")
async def update_lead(scope: TenantScopeDep, lead_id: UUID, body: LeadUpdate) -> LeadOut:
    lead = await service.update_lead(scope, lead_id, body)
    await scope.session.commit()
    await scope.session.refresh(lead)
    return LeadOut.model_validate(lead)


@router.delete("/{lead_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a lead")
async def delete_lead(scope: TenantScopeDep, lead_id: UUID) -> Response:
    await service.delete_lead(scope, lead_id)
    await scope.session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
