from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Query

from app.core.tenancy import TenantScopeDep
from app.schemas import ApprovalOut, ApproveBody, RewriteBody
from app.schemas.approvals import PendingCount, RewriteResult
from app.services import approvals

router = APIRouter()


@router.get("", response_model=list[ApprovalOut], summary="AI replies waiting for the team, or decided ones")
async def list_approvals(
    scope: TenantScopeDep,
    shown: Literal["pending", "decided"] = "pending",
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> list[ApprovalOut]:
    return await approvals.list_approvals(scope, shown, limit)


@router.get("/count", response_model=PendingCount, summary="How many replies are waiting")
async def pending_count(scope: TenantScopeDep) -> PendingCount:
    return PendingCount(pending=await approvals.count_pending(scope))


@router.post(
    "/{approval_id}/approve",
    response_model=ApprovalOut,
    summary="Send the reply, as written or edited",
    description="A visit the draft proposed is booked first; if that's no longer possible, 409 and "
    "nothing is sent.",
)
async def approve(scope: TenantScopeDep, approval_id: UUID, body: ApproveBody) -> ApprovalOut:
    approval = await approvals.approve(scope, approval_id, body.text)
    await scope.session.commit()
    return await approvals.to_out(scope, approval)


@router.post(
    "/{approval_id}/rewrite",
    response_model=RewriteResult,
    summary="Send the draft back with a note; the AI writes it again",
    description="The new draft waits for approval too. `approval` is null if the AI couldn't write one "
    "and the chat went to a person.",
)
async def rewrite(scope: TenantScopeDep, approval_id: UUID, body: RewriteBody) -> RewriteResult:
    new = await approvals.rewrite(scope, approval_id, body.note)
    await scope.session.commit()
    return RewriteResult(approval=await approvals.to_out(scope, new) if new else None)


@router.post(
    "/{approval_id}/take-over",
    response_model=ApprovalOut,
    summary="Send nothing; a person replies from the inbox",
)
async def take_over(scope: TenantScopeDep, approval_id: UUID) -> ApprovalOut:
    approval = await approvals.take_over(scope, approval_id)
    await scope.session.commit()
    return await approvals.to_out(scope, approval)
