// Shared domain types. Import them from here: import type { Lead } from "@/types";

export type { Approval, ApprovalContextMessage, ApprovalDecision, ApprovalKind, ApprovalStatus } from "./approval";
export type { CalendarStatus, Persona, PersonaGender, PersonaTone, Tenant, WhatsAppSettings } from "./business";
export type { AgentName, Channel, Language, Page } from "./common";
export type { Citation, Conversation, ConversationDetail, ConversationStatus, DeliveryStatus, LeadSummary, Message, MessageRole } from "./conversation";
export type { DocumentKind, DocumentStatus, KnowledgeDocument, KnowledgePassage, KnowledgeSearchResult } from "./knowledge";
export type { Lead, LeadCreate, LeadScore, LeadStage, LeadUpdate } from "./lead";
export type { Project, ProjectConfiguration, ProjectCreate, ProjectExtraction, ProjectSource, ProjectStatus, ProjectUpdate } from "./project";
export type { DailyCount, OverviewStats } from "./stats";
export type { AgentRun, EvalRun, RunStatus, TestChatReply, TraceStep, TraceStepKind } from "./trace";
export type { Availability, Booking, BookingStatus, BookingUpdate, FreeSlot, VisitHours } from "./visit";
