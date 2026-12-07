"""API schemas. These match the TypeScript types in web/src/lib/types.ts; keep the two in step."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel as _BaseModel
from pydantic import ConfigDict
from pydantic.alias_generators import to_camel


class BaseModel(_BaseModel):
    """Python uses snake_case; the JSON the frontend sees is camelCase."""

    model_config = ConfigDict(
        alias_generator=to_camel, populate_by_name=True, serialize_by_alias=True, from_attributes=True
    )


class TenantOut(BaseModel):
    id: UUID
    name: str
    slug: str
    template_id: str
    monthly_ai_cap_inr: int


Channel = Literal["whatsapp", "email", "web"]
LeadStage = Literal["new", "qualified", "visit_booked", "negotiation", "won", "lost"]
LeadScore = Literal["hot", "warm", "cold"]
AgentName = Literal["router", "sales", "support", "scheduler"]


class Lead(BaseModel):
    id: str
    name: str
    phone: str
    channel: Channel
    source: str
    stage: LeadStage
    score: LeadScore
    qualification: dict[str, str] = {}
    first_reply_seconds: int | None = None
    owner: str


class Approval(BaseModel):
    id: str
    kind: Literal["discount", "refund", "booking", "outbound_message"]
    lead_id: str
    requested_by: AgentName
    summary: str
    reason: str
    proposed_action: str
    risk: Literal["low", "medium", "high"]
    status: Literal["pending", "approved", "rejected"]


class ApprovalDecision(BaseModel):
    approve: bool
    edited_action: str | None = None
