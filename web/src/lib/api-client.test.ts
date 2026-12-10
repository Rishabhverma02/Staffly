import { describe, expect, it, vi } from "vitest";
import { ApiError, createApiClient, errorMessage, nullIfNotFound, TENANT_HEADER, toQuery } from "./api-client";

const TENANT = "00000000-0000-4000-8000-000000000001";

function client(response: Response | Error) {
  const fetch = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  return { fetch, api: createApiClient({ baseUrl: "http://api.test/", tenantId: TENANT, fetch }) };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("requests", () => {
  it("sends the business header, never caches, and parses JSON", async () => {
    const { fetch, api } = client(json({ items: [], total: 0, limit: 50, offset: 0 }));
    const page = await api.listLeads({ stage: "qualified", q: "rohan" });

    expect(page.total).toBe(0);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api.test/v1/leads?stage=qualified&q=rohan");
    expect(init.method).toBe("GET");
    expect(init.cache).toBe("no-store");
    expect((init.headers as Record<string, string>)[TENANT_HEADER]).toBe(TENANT);
    expect(init.body).toBeUndefined();
  });

  it("sends JSON bodies for writes", async () => {
    const { fetch, api } = client(json({ id: "m1", role: "human", text: "hi" }, 201));
    await api.sendReply("c 1", "hi");

    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api.test/v1/conversations/c%201/messages"); // ids are escaped
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ text: "hi" }));
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("returns nothing for 204 responses", async () => {
    const { api } = client(new Response(null, { status: 204 }));
    await expect(api.getLead("x")).resolves.toBeUndefined();
  });
});

describe("errors", () => {
  it("raises the API's message with its status", async () => {
    const { api } = client(json({ detail: "Lead not found" }, 404));
    const error = await api.getLead("x").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, message: "Lead not found" });
  });

  it("explains an unreachable API instead of a raw network error", async () => {
    const { api } = client(new TypeError("fetch failed"));
    const error = await api.overviewStats().catch((e) => e);
    expect(error).toMatchObject({ status: 0 });
    expect(error.message).toContain("Can't reach the Staffly API at http://api.test");
  });

  it("copes with a non-JSON error body", async () => {
    const { api } = client(new Response("Internal Server Error", { status: 500 }));
    await expect(api.overviewStats()).rejects.toMatchObject({ status: 500, message: "The request failed (HTTP 500)." });
  });
});

describe("errorMessage", () => {
  it("joins validation errors and drops pydantic's prefix", () => {
    const body = {
      detail: [
        { loc: ["body", "phone"], msg: "Value error, Enter a valid phone number, for example +91 98765 43210" },
        { loc: ["body", "source"], msg: "Field required" },
      ],
    };
    expect(errorMessage(422, body)).toBe("Enter a valid phone number, for example +91 98765 43210. Field required");
  });

  it("falls back to the status when there's no detail", () => {
    expect(errorMessage(502, null)).toBe("The request failed (HTTP 502).");
    expect(errorMessage(400, { detail: [] })).toBe("The request failed (HTTP 400).");
  });
});

describe("toQuery", () => {
  it("skips empty values", () => {
    expect(toQuery({ a: "1", b: undefined, c: null, d: "", e: 0 })).toBe("?a=1&e=0");
    expect(toQuery({})).toBe("");
  });
});

describe("traces and test chat", () => {
  it("lists a conversation's traces and fetches one", async () => {
    const { fetch, api } = client(json({ items: [], total: 0, limit: 1, offset: 0 }));
    await api.listTraces({ conversationId: "c1", limit: 1 });
    await api.getTrace("r/1");
    const urls = fetch.mock.calls.map((call) => (call as unknown as [string])[0]);
    expect(urls).toEqual(["http://api.test/v1/traces?conversationId=c1&limit=1", "http://api.test/v1/traces/r%2F1"]);
  });

  it("starts, writes to and deletes a test chat", async () => {
    const { fetch, api } = client(json({}, 201));
    await api.startTestChat();
    await api.sendTestMessage("c1", "price?");
    await api.listTestChats();
    const calls = fetch.mock.calls.map((call) => {
      const [url, init] = call as unknown as [string, RequestInit];
      return [init.method, url, init.body];
    });
    expect(calls).toEqual([
      ["POST", "http://api.test/v1/test-chat", undefined],
      ["POST", "http://api.test/v1/test-chat/c1/messages", JSON.stringify({ text: "price?" })],
      ["GET", "http://api.test/v1/test-chat", undefined],
    ]);

    const { fetch: del, api: api2 } = client(new Response(null, { status: 204 }));
    await expect(api2.deleteTestChat("c1")).resolves.toBeUndefined();
    expect((del.mock.calls[0] as unknown as [string, RequestInit])[1].method).toBe("DELETE");
  });
});

describe("nullIfNotFound", () => {
  it("turns a 404 into null and lets other errors through", () => {
    expect(nullIfNotFound(new ApiError(404, "gone"))).toBeNull();
    expect(() => nullIfNotFound(new ApiError(500, "boom"))).toThrow("boom");
    expect(() => nullIfNotFound(new TypeError("bug"))).toThrow(TypeError);
  });
});

describe("knowledge base", () => {
  it("uploads a file as multipart, without a JSON content type", async () => {
    const { fetch, api } = client(json({ id: "d1" }, 201));
    const file = new File(["Possession Dec 2027"], "Brochure.pdf", { type: "application/pdf" });
    await api.uploadDocument(file);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect([init.method, url]).toEqual(["POST", "http://api.test/v1/knowledge/documents"]);
    expect(init.body).toBeInstanceOf(FormData);
    expect(((init.body as FormData).get("file") as File).name).toBe("Brochure.pdf");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBeUndefined();
  });

  it("lists, adds text, searches and deletes", async () => {
    const { fetch, api } = client(json([]));
    await api.listDocuments();
    await api.addTextDocument({ name: "FAQ", text: "Q: Loan? A: Yes" });
    await api.searchKnowledge("parking price");
    const calls = fetch.mock.calls.map((call) => {
      const [url, init] = call as unknown as [string, RequestInit];
      return [init.method, url, init.body];
    });
    expect(calls).toEqual([
      ["GET", "http://api.test/v1/knowledge/documents", undefined],
      ["POST", "http://api.test/v1/knowledge/documents/text", JSON.stringify({ name: "FAQ", text: "Q: Loan? A: Yes" })],
      ["POST", "http://api.test/v1/knowledge/search", JSON.stringify({ query: "parking price" })],
    ]);
    const { fetch: del, api: api2 } = client(new Response(null, { status: 204 }));
    await api2.deleteDocument("d/1");
    expect((del.mock.calls[0] as unknown as [string])[0]).toBe("http://api.test/v1/knowledge/documents/d%2F1");
  });
});

describe("tenant", () => {
  it("reads the business and patches the persona", async () => {
    const { fetch, api } = client(json({ name: "Rahul", gender: "male", tone: "friendly", emojis: true }));
    await api.getTenant();
    await api.updatePersona({ name: "Rahul", gender: "male" });
    const calls = fetch.mock.calls.map((call) => {
      const [url, init] = call as unknown as [string, RequestInit];
      return [init.method, url, init.body];
    });
    expect(calls).toEqual([
      ["GET", "http://api.test/v1/tenant", undefined],
      ["PATCH", "http://api.test/v1/tenant/persona", JSON.stringify({ name: "Rahul", gender: "male" })],
    ]);
  });
});

describe("visits", () => {
  it("lists visits with filters and moves one", async () => {
    const { fetch, api } = client(json([]));
    await api.listBookings({ when: "past", status: "done" });
    expect((fetch.mock.calls[0] as unknown as [string])[0]).toBe("http://api.test/v1/bookings?when=past&status=done");

    const moved = client(json({ id: "b 1" }));
    await moved.api.updateBooking("b 1", { slot: "2026-12-13 11:00", notifyCustomer: true });
    const [url, init] = moved.fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api.test/v1/bookings/b%201");
    expect(init.method).toBe("PATCH");
    expect(init.body).toBe(JSON.stringify({ slot: "2026-12-13 11:00", notifyCustomer: true }));
  });

  it("reads and saves visit hours", async () => {
    const { fetch, api } = client(json({}));
    await api.updateVisitHours({ start: "09:00" });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api.test/v1/tenant/visit-hours");
    expect(init.method).toBe("PATCH");
  });
});

describe("Google Calendar", () => {
  it("starts connecting and disconnects", async () => {
    const { fetch, api } = client(json({ url: "https://accounts.google.com/x" }));
    expect((await api.connectCalendar()).url).toBe("https://accounts.google.com/x");
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api.test/v1/integrations/google/connect");
    expect(init.method).toBe("POST");

    const gone = client(new Response(null, { status: 204 }));
    await gone.api.disconnectCalendar();
    expect((gone.fetch.mock.calls[0] as unknown as [string, RequestInit])[1].method).toBe("DELETE");
  });
});

describe("approvals", () => {
  it("lists, counts, answers, takes over and dismisses", async () => {
    const { fetch, api } = client(json({}));
    await api.listApprovals("decided");
    await api.approvalCount();
    await api.answerApproval("a 1", "10% off");
    await api.takeOverApproval("a 1");
    await api.dismissApproval("a 1");
    const calls = fetch.mock.calls.map((call) => {
      const [url, init] = call as unknown as [string, RequestInit];
      return [init.method, url, init.body];
    });
    expect(calls).toEqual([
      ["GET", "http://api.test/v1/approvals?shown=decided", undefined],
      ["GET", "http://api.test/v1/approvals/count", undefined],
      ["POST", "http://api.test/v1/approvals/a%201/answer", JSON.stringify({ text: "10% off" })],
      ["POST", "http://api.test/v1/approvals/a%201/take-over", undefined],
      ["POST", "http://api.test/v1/approvals/a%201/dismiss", undefined],
    ]);
  });
});

describe("whatsapp", () => {
  it("reads and sets the connection", async () => {
    const { fetch, api } = client(json({}));
    await api.getWhatsApp();
    await api.setWhatsApp("106540352242922");
    const calls = fetch.mock.calls.map((call) => {
      const [url, init] = call as unknown as [string, RequestInit];
      return [init.method, url, init.body];
    });
    expect(calls).toEqual([
      ["GET", "http://api.test/v1/tenant/whatsapp", undefined],
      ["PUT", "http://api.test/v1/tenant/whatsapp", JSON.stringify({ phoneNumberId: "106540352242922" })],
    ]);
  });
});
