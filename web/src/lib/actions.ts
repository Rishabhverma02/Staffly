"use server";

// Server Actions: the browser calls these, they call the API with the business's credentials.
// Each returns a small result object instead of throwing, so forms can show the API's message.

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "./api";
import { ApiError } from "./api-client";
import { MAX_UPLOAD_BYTES } from "./knowledge";
import { projectFromDraft, type ProjectDraft } from "./projects";
import type {
  Approval,
  Availability,
  BookingStatus,
  ConversationStatus,
  KnowledgeSearchResult,
  ProjectExtraction,
  VisitHours,
  LeadScore,
  LeadStage,
  PersonaGender,
  PersonaTone,
} from "./types";

export type ActionResult = { ok: true; error?: undefined } | { ok: false; error: string };

const STAGES: LeadStage[] = ["new", "qualified", "visit_booked", "negotiation", "won", "lost"];
const SCORES: LeadScore[] = ["hot", "warm", "cold"];
const STATUSES: ConversationStatus[] = ["ai_handling", "needs_human", "human_handling", "closed"];

async function run(mutation: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await mutation();
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, error: error.message };
    throw error;
  }
  refresh(); // re-render the page with fresh data
  return { ok: true };
}

function text(form: FormData, key: string): string | undefined {
  const value = form.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return allowed.includes(value as T) ? (value as T) : undefined;
}

export async function createLeadAction(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const source = text(form, "source");
  if (!source) return { ok: false, error: "Choose where the lead came from." };
  if (!text(form, "phone") && !text(form, "email")) {
    return { ok: false, error: "Enter a phone number or an email." };
  }
  return run(() =>
    api.createLead({
      name: text(form, "name") ?? null,
      phone: text(form, "phone") ?? null,
      email: text(form, "email") ?? null,
      source,
      score: oneOf(text(form, "score"), SCORES),
    }),
  );
}

export async function updateLeadStageAction(leadId: string, stage: LeadStage): Promise<ActionResult> {
  if (!oneOf(stage, STAGES)) return { ok: false, error: "Unknown stage." };
  return run(() => api.updateLead(leadId, { stage }));
}

export async function sendReplyAction(
  conversationId: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const message = text(form, "text");
  if (!message) return { ok: false, error: "Type a message first." };
  return run(() => api.sendReply(conversationId, message));
}

export async function setConversationStatusAction(
  conversationId: string,
  status: ConversationStatus,
): Promise<ActionResult> {
  if (!oneOf(status, STATUSES)) return { ok: false, error: "Unknown status." };
  return run(() => api.updateConversation(conversationId, { status }));
}

// ---- AI assistant --------------------------------------------------------------------------------

const GENDERS: PersonaGender[] = ["female", "male"];
const TONES: PersonaTone[] = ["friendly", "professional"];

export async function updatePersonaAction(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const name = text(form, "name");
  if (!name) return { ok: false, error: "Give the assistant a name." };
  const gender = oneOf(form.get("gender"), GENDERS);
  const tone = oneOf(form.get("tone"), TONES);
  if (!gender || !tone) return { ok: false, error: "Choose a gender and a tone." };
  return run(() => api.updatePersona({ name, gender, tone, emojis: form.get("emojis") === "on" }));
}

// ---- Knowledge base ------------------------------------------------------------------------------

export type UploadResult = { ok: true; projectsFound: string[] } | { ok: false; error: string };

/** Add a file. The AI also looks for projects in it; their names come back so the owner can review them. */
export async function uploadDocumentAction(_previous: UploadResult | null, form: FormData): Promise<UploadResult> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a file first." };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "The file is larger than 10 MB." };
  let projectsFound: string[] = [];
  const outcome = await run(async () => {
    projectsFound = (await api.uploadDocument(file)).projectsFound ?? [];
  });
  return outcome.ok ? { ok: true, projectsFound } : outcome;
}

export async function addTextDocumentAction(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const name = text(form, "name");
  const body = text(form, "text");
  if (!name) return { ok: false, error: "Give the text a title, such as “FAQ”." };
  if (!body) return { ok: false, error: "Write or paste some text first." };
  return run(() => api.addTextDocument({ name, text: body }));
}

export async function deleteDocumentAction(documentId: string): Promise<ActionResult> {
  return run(() => api.deleteDocument(documentId));
}

export type SearchResult = { ok: true; result: KnowledgeSearchResult } | { ok: false; error: string };

/** What the AI would read for a question. Changes nothing, so the page isn't refreshed. */
export async function searchKnowledgeAction(_previous: SearchResult | null, form: FormData): Promise<SearchResult> {
  const query = text(form, "query");
  if (!query) return { ok: false, error: "Type a question first." };
  try {
    return { ok: true, result: await api.searchKnowledge(query) };
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, error: error.message };
    throw error;
  }
}

// ---- Projects ------------------------------------------------------------------------------------

/** Add a project (no id) or save changes to one. Saving marks a project found in a document as reviewed. */
export async function saveProjectAction(projectId: string | null, draft: ProjectDraft): Promise<ActionResult> {
  const checked = projectFromDraft(draft);
  if (!checked.ok) return checked;
  return run(() =>
    projectId ? api.updateProject(projectId, checked.body) : api.createProject(checked.body),
  );
}

/** Inactive projects stay saved but the AI stops suggesting them, e.g. when sold out. */
export async function setProjectActiveAction(projectId: string, isActive: boolean): Promise<ActionResult> {
  return run(() => api.updateProject(projectId, { isActive }));
}

/** The details found in a document are right as they are. */
export async function markProjectReviewedAction(projectId: string): Promise<ActionResult> {
  return run(() => api.updateProject(projectId, { needsReview: false }));
}

export async function deleteProjectAction(projectId: string): Promise<ActionResult> {
  return run(() => api.deleteProject(projectId));
}

export type ExtractionResult = { ok: true; result: ProjectExtraction } | { ok: false; error: string };

/** Read every document in the knowledge base for projects. */
export async function extractProjectsAction(): Promise<ExtractionResult> {
  let result: ProjectExtraction | undefined;
  const outcome = await run(async () => {
    result = await api.extractProjects();
  });
  return outcome.ok && result ? { ok: true, result } : { ok: false, error: outcome.error ?? "Something went wrong." };
}

// ---- Visits --------------------------------------------------------------------------------------

/** Move a visit to another free slot. With `notifyCustomer`, the AI writes to the customer about it. */
export async function rescheduleVisitAction(
  bookingId: string,
  slot: string,
  notifyCustomer: boolean,
): Promise<ActionResult> {
  if (!slot) return { ok: false, error: "Choose a new time." };
  return run(() => api.updateBooking(bookingId, { slot, notifyCustomer }));
}

/** Cancel a visit, or mark it done or a no-show. Only a cancellation is told to the customer. */
export async function setVisitStatusAction(
  bookingId: string,
  status: BookingStatus,
  notifyCustomer = false,
): Promise<ActionResult> {
  return run(() => api.updateBooking(bookingId, { status, notifyCustomer }));
}

export type AvailabilityResult = { ok: true; availability: Availability } | { ok: false; error: string };

/** The free slots, for choosing a new time. Changes nothing. */
export async function loadAvailabilityAction(): Promise<AvailabilityResult> {
  try {
    return { ok: true, availability: await api.bookingAvailability() };
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, error: error.message };
    throw error;
  }
}

export async function updateVisitHoursAction(hours: VisitHours): Promise<ActionResult> {
  if (!hours.days.length) return { ok: false, error: "Choose at least one day." };
  return run(() => api.updateVisitHours(hours));
}

// ---- WhatsApp -----------------------------------------------------------------------------------

/** Save the business's WhatsApp Phone number ID (digits, from Meta); empty disconnects. */
export async function setWhatsAppAction(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const value = (text(form, "phoneNumberId") ?? "").replace(/\s/g, "");
  if (value && !/^\d{5,30}$/.test(value)) {
    return { ok: false, error: "The Phone number ID is a long number, for example 106540352242922." };
  }
  return run(() => api.setWhatsApp(value || null));
}

// ---- Google Calendar -----------------------------------------------------------------------------

/** Send the owner to Google's sign-in. Google sends them back to Settings with the outcome. */
export async function connectCalendarAction(): Promise<ActionResult> {
  let url: string;
  try {
    url = (await api.connectCalendar()).url;
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, error: error.message };
    throw error;
  }
  if (!url.startsWith("https://accounts.google.com/")) return { ok: false, error: "Unexpected sign-in address." };
  redirect(url); // outside the try: redirect works by throwing
}

export async function disconnectCalendarAction(): Promise<ActionResult> {
  return run(() => api.disconnectCalendar());
}

// ---- Approvals ---------------------------------------------------------------------------------

/** Send the team's answer to the customer, as a message from the team. The AI builds on it. */
export async function answerAction(
  approvalId: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const answer = text(form, "answer");
  if (!answer) return { ok: false, error: "Write your answer first." };
  return run(() => api.answerApproval(approvalId, answer));
}

/** No answer needed. */
export async function dismissAction(approvalId: string): Promise<ActionResult> {
  return run(() => api.dismissApproval(approvalId));
}

/** A person replies from the chat, which opens; the AI pauses until it's handed back. */
export async function takeOverAction(approvalId: string): Promise<ActionResult> {
  let approval: Approval;
  try {
    approval = await api.takeOverApproval(approvalId);
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, error: error.message };
    throw error;
  }
  const page = approval.isTest ? "/dashboard/test-chat" : "/dashboard/inbox";
  redirect(`${page}?c=${encodeURIComponent(approval.conversationId)}`);
}

// ---- Test chat -----------------------------------------------------------------------------------

/** Start a new test chat and open it. */
export async function startTestChatAction(): Promise<ActionResult> {
  let id: string;
  try {
    id = (await api.startTestChat()).id;
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, error: error.message };
    throw error;
  }
  redirect(`/dashboard/test-chat?c=${encodeURIComponent(id)}`); // outside the try: redirect works by throwing
}

export async function sendTestMessageAction(
  conversationId: string,
  _previous: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const message = text(form, "text");
  if (!message) return { ok: false, error: "Type a message first." };
  return run(() => api.sendTestMessage(conversationId, message));
}

export async function deleteTestChatAction(conversationId: string): Promise<ActionResult> {
  try {
    await api.deleteTestChat(conversationId);
  } catch (error) {
    if (error instanceof ApiError) return { ok: false, error: error.message };
    throw error;
  }
  redirect("/dashboard/test-chat");
}