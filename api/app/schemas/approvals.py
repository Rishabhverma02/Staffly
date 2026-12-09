from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from app.schemas.base import AgentName, APIModel

ApprovalKind = Literal["discount", "payment", "commitment", "complaint", "every_reply"]
ApprovalStatus = Literal["pending", "approved", "rejected", "superseded"]
ApprovalDecisionKind = Literal["sent", "edited", "rewrite", "taken_over", "superseded"]
ReplyReview = Literal["all", "sensitive", "off"]


class ContextMessage(APIModel):
    """A message of the chat, shown above a held draft."""

    role: Literal["customer", "agent", "human"]
    text: str
    created_at: datetime


class ApprovalOut(APIModel):
    """An AI reply held for the team, and what they did with it."""

    id: UUID
    kind: ApprovalKind
    risk: Literal["low", "medium", "high"]
    status: ApprovalStatus
    decision: ApprovalDecisionKind | None
    summary: str
    reason: str
    requested_by: AgentName
    draft: str  # the AI's reply, as written
    final_text: str | None  # what was sent, if anything
    note: str | None  # the team's note when they asked for a rewrite
    visit: str | None  # what approving does to the customer's visit, e.g. "Book a visit Fri 11 Dec, 3:00 pm"
    lead_id: UUID
    lead_name: str
    is_test: bool  # from the test chat
    conversation_id: UUID
    context: list[ContextMessage]
    created_at: datetime
    decided_at: datetime | None


class ApproveBody(APIModel):
    """Send the draft. With `text`, the team's edited version is sent instead."""

    text: str | None = Field(default=None, max_length=4096)


class RewriteBody(APIModel):
    """What the AI should change: it writes the reply again following this note."""

    note: str = Field(min_length=1, max_length=1000)


class RewriteResult(APIModel):
    """The new draft, or None when the AI couldn't write one and the chat went to a person."""

    approval: ApprovalOut | None


class PendingCount(APIModel):
    pending: int


class ReplyReviewSettings(APIModel):
    """Which AI replies wait in Approvals before they're sent."""

    reply_review: ReplyReview
