from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from app.schemas.base import AgentName, APIModel, Channel, Language

# ai_handling: the AI replies. needs_human: the AI asked for a person.
# human_handling: a person took over and the AI is paused. closed: finished.
ConversationStatus = Literal["ai_handling", "needs_human", "human_handling", "closed"]
MessageRole = Literal["customer", "agent", "human", "system"]


class MessageOut(APIModel):
    id: UUID
    role: MessageRole
    agent: AgentName | None
    text: str
    citations: list[dict] | None
    trace_id: str | None = None  # the agent run that wrote this reply (Traces page)
    # On WhatsApp: pending | sent | delivered | read | failed (with why). None: not sent on a channel.
    delivery_status: Literal["pending", "sent", "delivered", "read", "failed"] | None = None
    delivery_error: str | None = None
    created_at: datetime


class MessageCreate(APIModel):
    """A reply typed by a person in the dashboard. It also pauses the AI on this conversation."""

    text: str = Field(min_length=1, max_length=4096)


class LeadSummary(APIModel):
    id: UUID
    name: str | None
    phone: str | None


class ConversationCreate(APIModel):
    lead_id: UUID
    channel: Channel


class ConversationUpdate(APIModel):
    status: ConversationStatus | None = None
    language: Language | None = None


class ConversationOut(APIModel):
    id: UUID
    lead_id: UUID
    channel: Channel
    language: Language | None
    status: ConversationStatus
    created_at: datetime
    updated_at: datetime
    lead: LeadSummary
    last_message: MessageOut | None = None


class ConversationDetail(ConversationOut):
    messages: list[MessageOut]
