from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query

from app.core.tenancy import TenantScopeDep
from app.schemas import AgentRunOut, Page
from app.services import traces as service

router = APIRouter()


@router.get("", response_model=Page[AgentRunOut], summary="List agent runs, newest first")
async def list_traces(
    scope: TenantScopeDep,
    conversation_id: Annotated[UUID | None, Query(alias="conversationId")] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> Page[AgentRunOut]:
    items, total = await service.list_traces(
        scope, conversation_id=conversation_id, limit=limit, offset=offset
    )
    return Page(items=items, total=total, limit=limit, offset=offset)


@router.get("/{run_id}", response_model=AgentRunOut, summary="One agent run with its steps")
async def get_trace(scope: TenantScopeDep, run_id: UUID) -> AgentRunOut:
    return await service.get_trace(scope, run_id)
