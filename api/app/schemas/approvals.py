from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from app.schemas.base import APIModel

# every_reply and the decisions sent / edited / rewrite / superseded: from the first version of CP8, when
# Approvals held AI replies before sending them. Only in the history now.
ApprovalKind = Literal["discount", "payment", "commitment", "complaint", "question", "every_reply"]
ApprovalStatus = Literal["pending", "approved", "rejected", "superseded"]
ApprovalDecisionKind = Literal[
    "answered", "taken_over", "dismissed", "sent", "edited", "rewrite", "superseded"
]


class ContextMessage(APIModel):
    """A message of the chat, shown on the card."""

    role: Literal["customer", "agent", "human"]
    text: str
    created_at: datetime


class ApprovalOut(APIModel):
    """A customer's question only the team can answer, and what the team did with it."""

    id: UUID
    kind: ApprovalKind
    risk: Literal["low", "medium", "high"]
    status: ApprovalStatus
    decision: ApprovalDecisionKind | None
    summary: str  # e.g. "Asked for a discount or an offer"
    question: str | None  # the customer's message
    draft: str  # what the AI replied: that the team will get back to them
    final_text: str | None  # the team's answer, if any
    lead_id: UUID
    lead_name: str
    is_test: bool  # from the test chat
    conversation_id: UUID
    context: list[ContextMessage]
    created_at: datetime
    decided_at: datetime | None


class AnswerBody(APIModel):
    """The team's answer: sent to the customer as a message from the team."""

    text: str = Field(min_length=1, max_length=4096)


class PendingCount(APIModel):
    pending: int
