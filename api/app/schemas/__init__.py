"""API schemas. Keep in step with the TypeScript types in web/src/lib/types.ts."""

from app.schemas.approvals import ApprovalOut, ApproveBody, ReplyReviewSettings, RewriteBody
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
from app.schemas.knowledge import (
    DocumentKind,
    DocumentOut,
    DocumentStatus,
    KnowledgeQuery,
    KnowledgeSearchOut,
    PassageOut,
    TextDocumentCreate,
)
from app.schemas.leads import LeadCreate, LeadOut, LeadScore, LeadStage, LeadUpdate, normalize_phone
from app.schemas.projects import (
    ProjectConfiguration,
    ProjectCreate,
    ProjectExtraction,
    ProjectOut,
    ProjectSource,
    ProjectStatus,
    ProjectUpdate,
)
from app.schemas.stats import DailyCount, FunnelStep, OverviewStats
from app.schemas.tenant import Persona, PersonaUpdate, TenantOut
from app.schemas.traces import AgentRunOut, RunStatus, TestChatReply, TraceStep

__all__ = [
    "APIModel",
    "AgentName",
    "AgentRunOut",
    "ApprovalOut",
    "ApproveBody",
    "ReplyReviewSettings",
    "RewriteBody",
    "Channel",
    "ConversationCreate",
    "ConversationDetail",
    "ConversationOut",
    "ConversationStatus",
    "ConversationUpdate",
    "DailyCount",
    "DocumentKind",
    "DocumentOut",
    "DocumentStatus",
    "FunnelStep",
    "KnowledgeQuery",
    "KnowledgeSearchOut",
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
    "OverviewStats",
    "Page",
    "PassageOut",
    "ProjectConfiguration",
    "ProjectCreate",
    "ProjectExtraction",
    "ProjectOut",
    "ProjectSource",
    "ProjectStatus",
    "ProjectUpdate",
    "Persona",
    "PersonaUpdate",
    "RunStatus",
    "TenantOut",
    "TestChatReply",
    "TextDocumentCreate",
    "TraceStep",
    "normalize_phone",
]
