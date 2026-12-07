"""API schemas. Keep in step with the TypeScript types in web/src/lib/types.ts."""

from app.schemas.approvals import Approval, ApprovalDecision
from app.schemas.base import AgentName, APIModel, Channel, Language, Page
from app.schemas.conversations import (
    ConversationCreate,
    ConversationDetail,
    ConversationOut,
    ConversationStatus,
    ConversationUpdate,
    LeadSummary,
    MessageCreate,
    MessageOut,
    MessageRole,
)
from app.schemas.leads import LeadCreate, LeadOut, LeadScore, LeadStage, LeadUpdate, normalize_phone
from app.schemas.tenant import TenantOut

__all__ = [
    "APIModel",
    "AgentName",
    "Approval",
    "ApprovalDecision",
    "Channel",
    "ConversationCreate",
    "ConversationDetail",
    "ConversationOut",
    "ConversationStatus",
    "ConversationUpdate",
    "Language",
    "LeadCreate",
    "LeadOut",
    "LeadScore",
    "LeadStage",
    "LeadSummary",
    "LeadUpdate",
    "MessageCreate",
    "MessageOut",
    "MessageRole",
    "Page",
    "TenantOut",
    "normalize_phone",
]
