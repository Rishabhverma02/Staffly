from datetime import datetime
from typing import Literal
from uuid import UUID

from app.schemas.approvals import ApprovalOut
from app.schemas.base import APIModel
from app.schemas.conversations import ConversationDetail, MessageOut

RunStatus = Literal["ok", "blocked", "skipped", "error"]
StepKind = Literal["agent", "llm", "tool", "retrieval", "guardrail"]


class TraceStep(APIModel):
    kind: StepKind
    name: str
    detail: str
    duration_ms: int
    status: Literal["ok", "blocked", "error"]
    cost_inr: float | None = None


class AgentRunOut(APIModel):
    """One run of the agents for one customer message."""

    id: UUID
    conversation_id: UUID
    lead_name: str | None
    status: RunStatus
    intent: str | None
    agent: str | None
    input: str | None  # the customer's message, PII-masked
    output: str | None  # the reply sent, if any
    steps: list[TraceStep]
    total_ms: int
    cost_inr: float
    error: str | None
    created_at: datetime


class TestChatReply(APIModel):
    """What happened after a test message: the stored message, the AI's reply (if any) and its trace."""

    customer_message: MessageOut
    reply: MessageOut | None
    trace: AgentRunOut
    conversation: ConversationDetail
    approval: ApprovalOut | None = None  # the reply waiting for the team (Approvals), if it was held
