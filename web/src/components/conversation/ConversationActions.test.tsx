import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { actionsFor, replyRows } from "./conversation.utils";

const actions = vi.hoisted(() => ({ setConversationStatusAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { ConversationActions } = await import("./ConversationActions");

beforeEach(() => vi.clearAllMocks());

describe("ConversationActions", () => {
  it("hands the chat back to the AI", async () => {
    actions.setConversationStatusAction.mockResolvedValue({ ok: true });
    render(<ConversationActions conversationId="c1" status="human_handling" />);
    await userEvent.click(screen.getByRole("button", { name: "Hand back to AI" }));
    expect(actions.setConversationStatusAction).toHaveBeenCalledWith("c1", "ai_handling");
  });

  it("shows why a change failed", async () => {
    actions.setConversationStatusAction.mockResolvedValue({ ok: false, error: "Conversation not found" });
    render(<ConversationActions conversationId="c1" status="closed" />);
    await userEvent.click(screen.getByRole("button", { name: "Reopen" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Conversation not found");
  });

  it("offers the right next steps for each status", () => {
    const labels = (s: Parameters<typeof actionsFor>[0]) => actionsFor(s).map((a) => a.label);
    expect(labels("ai_handling")).toEqual(["Take over", "Close"]);
    expect(labels("needs_human")).toEqual(["Take over", "Close"]);
    expect(labels("human_handling")).toEqual(["Hand back to AI", "Close"]);
    expect(labels("closed")).toEqual(["Reopen"]);
  });
});

describe("replyRows", () => {
  it("grows with the text, from one line to six", () => {
    expect(replyRows("")).toBe(1);
    expect(replyRows("a\nb\nc")).toBe(3);
    expect(replyRows("x".repeat(200))).toBe(3);
    expect(replyRows("\n".repeat(20))).toBe(6);
  });
});
