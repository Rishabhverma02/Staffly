from typing import Literal

from app.schemas.base import AgentName, APIModel


class Approval(APIModel):
    id: str
    kind: Literal["discount", "refund", "booking", "outbound_message"]
    lead_id: str
    requested_by: AgentName
    summary: str
    reason: str
    proposed_action: str
    risk: Literal["low", "medium", "high"]
    status: Literal["pending", "approved", "rejected"]


class ApprovalDecision(APIModel):
    approve: bool
    edited_action: str | None = None
