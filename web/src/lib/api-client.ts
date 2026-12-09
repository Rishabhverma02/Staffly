// A typed client for the Staffly API. Pure: no environment access, so it can be unit-tested with a
// fake fetch. The server-only instance the app uses lives in ./api.ts.

import type {
  AgentRun,
  Approval,
  Availability,
  Booking,
  BookingStatus,
  BookingUpdate,
  CalendarStatus,
  Channel,
  Conversation,
  ConversationDetail,
  ConversationStatus,
  KnowledgeDocument,
  KnowledgeSearchResult,
  Project,
  ProjectCreate,
  ProjectExtraction,
  ProjectUpdate,
  Language,
  Lead,
  LeadCreate,
  LeadScore,
  LeadStage,
  LeadUpdate,
  Message,
  OverviewStats,
  Page,
  Persona,
  ReplyReview,
  Tenant,
  TestChatReply,
  VisitHours,
} from "./types";

export const TENANT_HEADER = "X-Tenant-ID";

export class ApiError extends Error {
  constructor(
    public readonly status: number, // 0 when the API could not be reached at all
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** For `.catch()`: a 404 becomes null (e.g. an old link to something deleted); other errors go on. */
export function nullIfNotFound(error: unknown): null {
  if (error instanceof ApiError && error.status === 404) return null;
  throw error;
}

/** Turn a FastAPI error body into one sentence a person can act on. */
export function errorMessage(status: number, body: unknown): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    // Validation errors: [{ loc: ["body", "phone"], msg: "Value error, Enter a valid phone number" }, ...]
    return detail
      .map((d: { msg?: unknown }) => String(d?.msg ?? "").replace(/^Value error, /, ""))
      .filter(Boolean)
      .join(". ");
  }
  return `The request failed (HTTP ${status}).`;
}

type Query = Record<string, string | number | undefined | null>;

export function toQuery(query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

export interface ApiClientOptions {
  baseUrl: string;
  tenantId: string;
  fetch?: typeof fetch;
}

export function createApiClient({ baseUrl, tenantId, fetch: fetchImpl = fetch }: ApiClientOptions) {
  const root = baseUrl.replace(/\/+$/, "");

  async function request<T>(method: string, path: string, options: { body?: unknown; query?: Query } = {}) {
    const headers: Record<string, string> = { [TENANT_HEADER]: tenantId, Accept: "application/json" };
    const isForm = options.body instanceof FormData; // file uploads: fetch sets the multipart header
    if (options.body !== undefined && !isForm) headers["Content-Type"] = "application/json";

    let response: Response;
    try {
      response = await fetchImpl(`${root}${path}${toQuery(options.query)}`, {
        method,
        headers,
        body: options.body === undefined ? undefined : isForm ? (options.body as FormData) : JSON.stringify(options.body),
        cache: "no-store", // dashboard data must always be current
      });
    } catch {
      throw new ApiError(0, `Can't reach the Staffly API at ${root}. Is the backend running?`);
    }

    if (response.status === 204) return undefined as T;
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(response.status, errorMessage(response.status, body));
    return body as T;
  }

  return {
    listLeads: (query: { stage?: LeadStage; score?: LeadScore; q?: string; limit?: number; offset?: number } = {}) =>
      request<Page<Lead>>("GET", "/v1/leads", { query }),
    getLead: (id: string) => request<Lead>("GET", `/v1/leads/${encodeURIComponent(id)}`),
    createLead: (body: LeadCreate) => request<Lead>("POST", "/v1/leads", { body }),
    updateLead: (id: string, body: LeadUpdate) =>
      request<Lead>("PATCH", `/v1/leads/${encodeURIComponent(id)}`, { body }),

    listConversations: (
      query: { status?: ConversationStatus; channel?: Channel; leadId?: string; limit?: number } = {},
    ) => request<Page<Conversation>>("GET", "/v1/conversations", { query }),
    getConversation: (id: string) =>
      request<ConversationDetail>("GET", `/v1/conversations/${encodeURIComponent(id)}`),
    updateConversation: (id: string, body: { status?: ConversationStatus; language?: Language }) =>
      request<Conversation>("PATCH", `/v1/conversations/${encodeURIComponent(id)}`, { body }),
    sendReply: (id: string, text: string) =>
      request<Message>("POST", `/v1/conversations/${encodeURIComponent(id)}/messages`, { body: { text } }),

    getTenant: () => request<Tenant>("GET", "/v1/tenant"),
    updatePersona: (body: Partial<Persona>) => request<Persona>("PATCH", "/v1/tenant/persona", { body }),

    overviewStats: () => request<OverviewStats>("GET", "/v1/stats/overview"),

    listTraces: (query: { conversationId?: string; limit?: number; offset?: number } = {}) =>
      request<Page<AgentRun>>("GET", "/v1/traces", { query }),
    getTrace: (id: string) => request<AgentRun>("GET", `/v1/traces/${encodeURIComponent(id)}`),

    listDocuments: () => request<KnowledgeDocument[]>("GET", "/v1/knowledge/documents"),
    uploadDocument: (file: File) => {
      const form = new FormData();
      form.append("file", file, file.name);
      return request<KnowledgeDocument>("POST", "/v1/knowledge/documents", { body: form });
    },
    addTextDocument: (body: { name: string; text: string }) =>
      request<KnowledgeDocument>("POST", "/v1/knowledge/documents/text", { body }),
    deleteDocument: (id: string) => request<void>("DELETE", `/v1/knowledge/documents/${encodeURIComponent(id)}`),
    searchKnowledge: (query: string) =>
      request<KnowledgeSearchResult>("POST", "/v1/knowledge/search", { body: { query } }),

    listProjects: () => request<Project[]>("GET", "/v1/projects"),
    createProject: (body: ProjectCreate) => request<Project>("POST", "/v1/projects", { body }),
    updateProject: (id: string, body: ProjectUpdate) =>
      request<Project>("PATCH", `/v1/projects/${encodeURIComponent(id)}`, { body }),
    deleteProject: (id: string) => request<void>("DELETE", `/v1/projects/${encodeURIComponent(id)}`),
    extractProjects: () => request<ProjectExtraction>("POST", "/v1/projects/extract"),

    listBookings: (query: { when?: "upcoming" | "past"; status?: BookingStatus } = {}) =>
      request<Booking[]>("GET", "/v1/bookings", { query }),
    bookingAvailability: () => request<Availability>("GET", "/v1/bookings/availability"),
    updateBooking: (id: string, body: BookingUpdate) =>
      request<Booking>("PATCH", `/v1/bookings/${encodeURIComponent(id)}`, { body }),
    getCalendarStatus: () => request<CalendarStatus>("GET", "/v1/integrations/google"),
    connectCalendar: () => request<{ url: string }>("POST", "/v1/integrations/google/connect"),
    disconnectCalendar: () => request<void>("DELETE", "/v1/integrations/google"),
    getVisitHours: () => request<VisitHours>("GET", "/v1/tenant/visit-hours"),
    updateVisitHours: (body: Partial<VisitHours>) =>
      request<VisitHours>("PATCH", "/v1/tenant/visit-hours", { body }),

    listApprovals: (shown: "pending" | "decided" = "pending") =>
      request<Approval[]>("GET", "/v1/approvals", { query: { shown } }),
    approvalCount: () => request<{ pending: number }>("GET", "/v1/approvals/count"),
    approve: (id: string, text?: string) =>
      request<Approval>("POST", `/v1/approvals/${encodeURIComponent(id)}/approve`, { body: text ? { text } : {} }),
    rewriteApproval: (id: string, note: string) =>
      request<{ approval: Approval | null }>("POST", `/v1/approvals/${encodeURIComponent(id)}/rewrite`, {
        body: { note },
      }),
    takeOverApproval: (id: string) =>
      request<Approval>("POST", `/v1/approvals/${encodeURIComponent(id)}/take-over`),
    getReplyReview: () => request<{ replyReview: ReplyReview }>("GET", "/v1/tenant/reply-review"),
    setReplyReview: (replyReview: ReplyReview) =>
      request<{ replyReview: ReplyReview }>("PUT", "/v1/tenant/reply-review", { body: { replyReview } }),
    listTestChats: () => request<Page<Conversation>>("GET", "/v1/test-chat"),
    startTestChat: () => request<ConversationDetail>("POST", "/v1/test-chat"),
    sendTestMessage: (id: string, text: string) =>
      request<TestChatReply>("POST", `/v1/test-chat/${encodeURIComponent(id)}/messages`, { body: { text } }),
    deleteTestChat: (id: string) => request<void>("DELETE", `/v1/test-chat/${encodeURIComponent(id)}`),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
