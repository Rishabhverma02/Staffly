"use server";

// Server Actions: the browser calls these, they call the API with the business's credentials.
// Each returns a small result object instead of throwing, so forms can show the API's message.

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "./api";
import { ApiError } from "./api-client";
import { MAX_UPLOAD_BYTES } from "./knowledge";
import type {
  ConversationStatus,
  KnowledgeSearchResult,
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

export async function uploadDocumentAction(_previous: ActionResult | null, form: FormData): Promise<ActionResult> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a file first." };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "The file is larger than 10 MB." };
  return run(() => api.uploadDocument(file));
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
  redirect(`/test-chat?c=${encodeURIComponent(id)}`); // outside the try: redirect works by throwing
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
  redirect("/test-chat");
}