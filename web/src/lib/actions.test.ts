import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api-client";

// Server Actions call the API and then refresh the page. Both are replaced here.
const api = vi.hoisted(() => ({
  createLead: vi.fn(),
  updateLead: vi.fn(),
  sendReply: vi.fn(),
  updateConversation: vi.fn(),
}));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ api }));
vi.mock("next/cache", () => ({ refresh }));

const { createLeadAction, sendReplyAction, setConversationStatusAction, updateLeadStageAction } = await import(
  "./actions"
);

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createLeadAction", () => {
  it("creates the lead with trimmed values and refreshes the page", async () => {
    api.createLead.mockResolvedValue({ id: "l1" });
    const result = await createLeadAction(
      null,
      form({ name: " Rohan ", phone: "98765 43210", email: "", source: "Referral", score: "hot" }),
    );
    expect(result).toEqual({ ok: true });
    expect(api.createLead).toHaveBeenCalledWith({
      name: "Rohan",
      phone: "98765 43210",
      email: null,
      source: "Referral",
      score: "hot",
    });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("checks required fields before calling the API", async () => {
    expect(await createLeadAction(null, form({ phone: "9876543210" }))).toEqual({
      ok: false,
      error: "Choose where the lead came from.",
    });
    expect(await createLeadAction(null, form({ source: "Referral", name: "X" }))).toEqual({
      ok: false,
      error: "Enter a phone number or an email.",
    });
    expect(api.createLead).not.toHaveBeenCalled();
  });

  it("ignores an unknown score instead of sending it", async () => {
    api.createLead.mockResolvedValue({});
    await createLeadAction(null, form({ phone: "9876543210", source: "Referral", score: "lukewarm" }));
    expect(api.createLead.mock.calls[0][0].score).toBeUndefined();
  });

  it("returns the API's message and does not refresh when the API refuses", async () => {
    api.createLead.mockRejectedValue(new ApiError(409, "A lead with this phone number already exists"));
    const result = await createLeadAction(null, form({ phone: "9876543210", source: "Referral" }));
    expect(result).toEqual({ ok: false, error: "A lead with this phone number already exists" });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("lets unexpected errors through to the error page", async () => {
    api.createLead.mockRejectedValue(new Error("bug"));
    await expect(createLeadAction(null, form({ phone: "9876543210", source: "Referral" }))).rejects.toThrow("bug");
  });
});

describe("other actions", () => {
  it("changes a lead's stage", async () => {
    api.updateLead.mockResolvedValue({});
    expect(await updateLeadStageAction("l1", "won")).toEqual({ ok: true });
    expect(api.updateLead).toHaveBeenCalledWith("l1", { stage: "won" });
  });

  it("refuses an unknown stage or status (actions are public endpoints)", async () => {
    expect(await updateLeadStageAction("l1", "maybe" as never)).toMatchObject({ ok: false });
    expect(await setConversationStatusAction("c1", "sleeping" as never)).toMatchObject({ ok: false });
    expect(api.updateLead).not.toHaveBeenCalled();
    expect(api.updateConversation).not.toHaveBeenCalled();
  });

  it("sends a reply, but not an empty one", async () => {
    api.sendReply.mockResolvedValue({});
    expect(await sendReplyAction("c1", null, form({ text: "   " }))).toMatchObject({ ok: false });
    expect(await sendReplyAction("c1", null, form({ text: " Calling you now " }))).toEqual({ ok: true });
    expect(api.sendReply).toHaveBeenCalledWith("c1", "Calling you now");
  });

  it("changes a conversation's status", async () => {
    api.updateConversation.mockResolvedValue({});
    expect(await setConversationStatusAction("c1", "human_handling")).toEqual({ ok: true });
    expect(api.updateConversation).toHaveBeenCalledWith("c1", { status: "human_handling" });
  });
});
