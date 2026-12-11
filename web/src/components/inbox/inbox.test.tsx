import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeConversation, makeLead, makeMessage, minutesAgo, NOW } from "@/test/fixtures";

const actions = vi.hoisted(() => ({ sendReplyAction: vi.fn(), setConversationStatusAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const { InboxView, inboxHref, preview } = await import("./inbox-view");
const { actionsFor } = await import("./conversation-actions");

beforeEach(() => vi.clearAllMocks());

const thread = makeConversation({
  status: "needs_human",
  messages: [
    makeMessage({ text: "Can you do 1.15?", createdAt: "2026-12-07T05:01:00Z" }),
    makeMessage({
      role: "agent",
      agent: "sales",
      text: "Let me check.",
      citations: [{ docName: "Price sheet.pdf", snippet: "3 BHK ₹92L" }],
    }),
    makeMessage({ role: "system", text: "Discount request sent for approval." }),
    makeMessage({ role: "human", text: "Anil here." }),
  ],
});
const other = makeConversation({ lead: { id: "l2", name: "Imran Shaikh", phone: null }, updatedAt: minutesAgo(38) });
const lead = makeLead({ id: thread.leadId, qualification: { budget: "₹1.2Cr", parking: "2 cars" } });

function renderInbox(props: Partial<React.ComponentProps<typeof InboxView>> = {}) {
  return render(
    <InboxView conversations={[thread, other]} filter="all" selected={thread} lead={lead} now={NOW} {...props} />,
  );
}

describe("InboxView", () => {
  it("lists conversations with links that keep the filter", () => {
    renderInbox({ filter: "needs_human" });
    const link = screen.getByRole("link", { name: /Imran Shaikh/ });
    expect(link).toHaveAttribute("href", `/dashboard/inbox?status=needs_human&c=${other.id}`);
    expect(screen.getByRole("link", { name: "Needs a person" })).toHaveAttribute("aria-current", "page");
    expect(within(link).getByText("38m ago")).toBeInTheDocument();
  });

  it("shows the thread in order with agents, citations, notes and times", () => {
    renderInbox();
    const messages = within(screen.getByRole("list", { name: "Messages" })).getAllByRole("listitem");
    expect(messages.map((m) => m.textContent)).toEqual([
      expect.stringContaining("Can you do 1.15?"),
      expect.stringContaining("Let me check."),
      "Discount request sent for approval.",
      expect.stringContaining("Anil here."),
    ]);
    expect(within(messages[0]).getByText("10:31")).toBeInTheDocument(); // India time
    expect(within(messages[1]).getByText("Sales agent")).toBeInTheDocument();
    expect(within(messages[1]).getByTitle("3 BHK ₹92L")).toHaveTextContent("Price sheet.pdf");
    expect(within(messages[3]).getByText("Team")).toBeInTheDocument();
  });

  it("explains the status and offers the matching actions", () => {
    renderInbox();
    expect(screen.getByText(/The AI asked for a person/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take over" })).toBeInTheDocument();
  });

  it("shows the lead's qualification, including fields the template doesn't know", () => {
    renderInbox();
    const panel = screen.getByRole("complementary", { name: "Lead details" });
    expect(within(panel).getByText("₹1.2Cr")).toBeInTheDocument();
    expect(within(panel).getAllByText("Not asked yet")).toHaveLength(4);
    expect(within(panel).getByText("parking")).toBeInTheDocument();
    expect(within(panel).getByText("+91 98765 43210")).toBeInTheDocument();
  });

  it("handles an empty inbox", () => {
    renderInbox({ conversations: [], selected: null, lead: null });
    expect(screen.getByText("No conversations here.")).toBeInTheDocument();
    expect(screen.getByText("Select a conversation")).toBeInTheDocument();
  });
});

describe("ReplyForm", () => {
  it("sends the reply and clears the box", async () => {
    actions.sendReplyAction.mockResolvedValue({ ok: true });
    renderInbox();
    const box = screen.getByLabelText("Reply as a person");
    await userEvent.type(box, "Calling you now");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(actions.sendReplyAction.mock.calls[0][0]).toBe(thread.id);
    expect((actions.sendReplyAction.mock.calls[0][2] as FormData).get("text")).toBe("Calling you now");
    await vi.waitFor(() => expect(box).toHaveValue(""));
  });

  it("keeps the text and shows why when sending fails", async () => {
    actions.sendReplyAction.mockResolvedValue({ ok: false, error: "Conversation not found" });
    renderInbox();
    const box = screen.getByLabelText("Reply as a person");
    await userEvent.type(box, "Hello");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Conversation not found");
    expect(box).toHaveValue("Hello");
  });

  it("can't send an empty message", () => {
    renderInbox();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });
});

describe("ConversationActions", () => {
  it("takes over from the AI", async () => {
    actions.setConversationStatusAction.mockResolvedValue({ ok: true });
    renderInbox();
    await userEvent.click(screen.getByRole("button", { name: "Take over" }));
    expect(actions.setConversationStatusAction).toHaveBeenCalledWith(thread.id, "human_handling");
  });

  it("offers the right next steps for each status", () => {
    const labels = (s: Parameters<typeof actionsFor>[0]) => actionsFor(s).map((a) => a.label);
    expect(labels("ai_handling")).toEqual(["Take over", "Close"]);
    expect(labels("needs_human")).toEqual(["Take over", "Close"]);
    expect(labels("human_handling")).toEqual(["Hand back to AI", "Close"]);
    expect(labels("closed")).toEqual(["Reopen"]);
  });
});

describe("helpers", () => {
  it("builds inbox links", () => {
    expect(inboxHref("all")).toBe("/dashboard/inbox");
    expect(inboxHref("all", "c1")).toBe("/dashboard/inbox?c=c1");
    expect(inboxHref("closed", "c1")).toBe("/dashboard/inbox?status=closed&c=c1");
  });

  it("previews the last message with who sent it", () => {
    expect(preview(null)).toBe("No messages yet");
    expect(preview(makeMessage({ text: "hi" }))).toBe("hi");
    expect(preview(makeMessage({ role: "agent", text: "hello" }))).toBe("AI: hello");
    expect(preview(makeMessage({ role: "human", text: "hey" }))).toBe("You: hey");
  });
});
