from fastapi import APIRouter, HTTPException

from app.schemas import Approval, ApprovalDecision

router = APIRouter()


@router.get("", response_model=list[Approval])
async def list_approvals(status: str = "pending") -> list[Approval]:
    # TODO(phase 2): query approvals for the caller's tenant.
    return []


@router.post("/{approval_id}/decision", response_model=Approval)
async def decide(approval_id: str, decision: ApprovalDecision) -> Approval:
    # TODO(phase 2): record the decision, then resume the paused agent run
    # (LangGraph interrupt) so it carries out or cancels the proposed action.
    raise HTTPException(status_code=501, detail="Not implemented yet")
