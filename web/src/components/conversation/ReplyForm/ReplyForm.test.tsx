import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({ sendReplyAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { ReplyForm } = await import("./ReplyForm");

beforeEach(() => vi.clearAllMocks());

describe("ReplyForm", () => {
  it("sends the reply and clears the box", async () => {
    actions.sendReplyAction.mockResolvedValue({ ok: true });
    render(<ReplyForm conversationId="c1" />);
    const box = screen.getByLabelText("Reply as a person");
    await userEvent.type(box, "Calling you now");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(actions.sendReplyAction.mock.calls[0][0]).toBe("c1");
    expect((actions.sendReplyAction.mock.calls[0][2] as FormData).get("text")).toBe("Calling you now");
    await vi.waitFor(() => expect(box).toHaveValue(""));
  });

  it("sends on Enter and adds a line on Shift+Enter", async () => {
    actions.sendReplyAction.mockResolvedValue({ ok: true });
    render(<ReplyForm conversationId="c1" label="Reply as the team" />);
    const box = screen.getByLabelText("Reply as the team");
    await userEvent.type(box, "Line one{Shift>}{Enter}{/Shift}Line two");
    expect(box).toHaveValue("Line one\nLine two");
    expect(box).toHaveAttribute("rows", "2");
    await userEvent.type(box, "{Enter}");
    expect((actions.sendReplyAction.mock.calls[0][2] as FormData).get("text")).toBe("Line one\nLine two");
  });

  it("keeps the text and shows why when sending fails", async () => {
    actions.sendReplyAction.mockResolvedValue({ ok: false, error: "Conversation not found" });
    render(<ReplyForm conversationId="c1" />);
    const box = screen.getByLabelText("Reply as a person");
    await userEvent.type(box, "Hello");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Conversation not found");
    expect(box).toHaveValue("Hello");
  });

  it("can't send an empty message", () => {
    render(<ReplyForm conversationId="c1" />);
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });
});
