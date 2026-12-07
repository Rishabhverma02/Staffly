import { describe, expect, it, vi } from "vitest";
import { ApiError, createApiClient, errorMessage, TENANT_HEADER, toQuery } from "./api-client";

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
