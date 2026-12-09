from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Query

from app.core.tenancy import TenantScopeDep
from app.schemas import AnswerBody, ApprovalOut
from app.schemas.approvals import PendingCount
from app.services import approvals

router = APIRouter()


@router.get("", response_model=list[ApprovalOut], summary="Questions waiting for the team, or decided ones")
async def list_approvals(
    scope: TenantScopeDep,
    shown: Literal["pending", "decided"] = "pending",
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> list[ApprovalOut]:
    return await approvals.list_approvals(scope, shown, limit)


@router.get("/count", response_model=PendingCount, summary="How many questions are waiting")
async def pending_count(scope: TenantScopeDep) -> PendingCount:
    return PendingCount(pending=await approvals.count_pending(scope))


@router.get("/{approval_id}", response_model=ApprovalOut, summary="One question and what happened to it")
async def get_approval(scope: TenantScopeDep, approval_id: UUID) -> ApprovalOut:
    return await approvals.to_out(scope, await approvals.get_approval(scope, approval_id))


@router.post(
    "/{approval_id}/answer",
    response_model=ApprovalOut,
    summary="Send the team's answer to the customer",
    description="Sent as a message from the team. The AI keeps the chat, and builds on the answer.",
)
async def answer(scope: TenantScopeDep, approval_id: UUID, body: AnswerBody) -> ApprovalOut:
    approval = await approvals.answer(scope, approval_id, body.text)
    await scope.session.commit()
    return await approvals.to_out(scope, approval)


@router.post(
    "/{approval_id}/take-over",
    response_model=ApprovalOut,
    summary="A person replies from the chat; the AI pauses",
)
async def take_over(scope: TenantScopeDep, approval_id: UUID) -> ApprovalOut:
    approval = await approvals.take_over(scope, approval_id)
    await scope.session.commit()
    return await approvals.to_out(scope, approval)


@router.post("/{approval_id}/dismiss", response_model=ApprovalOut, summary="No answer needed")
async def dismiss(scope: TenantScopeDep, approval_id: UUID) -> ApprovalOut:
    approval = await approvals.dismiss(scope, approval_id)
    await scope.session.commit()
    return await approvals.to_out(scope, approval)
