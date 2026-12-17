import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { suggestions } from "../content";

const actions = vi.hoisted(() => ({ sendTestMessageAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { TestChatComposer } = await import("./TestChatComposer");

beforeEach(() => vi.clearAllMocks());

describe("TestChatComposer", () => {
  it("sends what you type, shows it while the AI works, then clears", async () => {
    let finish: (value: { ok: true }) => void = () => {};
    actions.sendTestMessageAction.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<TestChatComposer conversationId="c1" aiPaused={false} />);

    const input = screen.getByLabelText("Message as the customer");
    await userEvent.type(input, "  Any discount?  {Enter}");
    expect(await screen.findByText("AI is typing…")).toBeInTheDocument();
    expect(screen.getByText("Any discount?")).toBeInTheDocument();
    const [id, , form] = actions.sendTestMessageAction.mock.calls[0];
    expect(id).toBe("c1");
    expect((form as FormData).get("text")).toBe("Any discount?");

    await act(async () => finish({ ok: true }));
    expect(input).toHaveValue("");
    expect(screen.queryByText("AI is typing…")).not.toBeInTheDocument();
  });

  it("sends a suggestion with one click", async () => {
    actions.sendTestMessageAction.mockResolvedValue({ ok: true });
    render(<TestChatComposer conversationId="c1" aiPaused={false} />);
    await userEvent.click(screen.getByRole("button", { name: suggestions[3] }));
    expect((actions.sendTestMessageAction.mock.calls[0][2] as FormData).get("text")).toBe(suggestions[3]);
  });

  it("keeps your text and shows the error when sending fails", async () => {
    actions.sendTestMessageAction.mockResolvedValue({ ok: false, error: "Test chat not found" });
    render(<TestChatComposer conversationId="c1" aiPaused={false} />);
    const input = screen.getByLabelText("Message as the customer");
    await userEvent.type(input, "Hello{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("Test chat not found");
    expect(input).toHaveValue("Hello");
  });

  it("doesn't send an empty message", async () => {
    render(<TestChatComposer conversationId="c1" aiPaused={false} />);
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Message as the customer"), "   {Enter}");
    expect(actions.sendTestMessageAction).not.toHaveBeenCalled();
  });
});
