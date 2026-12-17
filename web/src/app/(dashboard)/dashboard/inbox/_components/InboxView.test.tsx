import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeConversation, makeLead, makeMessage, minutesAgo, NOW } from "@/test/fixtures";

const actions = vi.hoisted(() => ({ sendReplyAction: vi.fn(), setConversationStatusAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { InboxView } = await import("./InboxView");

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
    // The panel shows from 1280px and jsdom is 1024px wide, so find it by label: hidden elements have no role name.
    const panel = screen.getByLabelText("Lead details");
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

describe("InboxView actions", () => {
  it("takes over the open chat from the AI", async () => {
    actions.setConversationStatusAction.mockResolvedValue({ ok: true });
    renderInbox();
    await userEvent.click(screen.getByRole("button", { name: "Take over" }));
    expect(actions.setConversationStatusAction).toHaveBeenCalledWith(thread.id, "human_handling");
  });

  it("replies from the open chat", async () => {
    actions.sendReplyAction.mockResolvedValue({ ok: true });
    renderInbox();
    await userEvent.type(screen.getByLabelText("Reply as a person"), "Calling you now");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(actions.sendReplyAction.mock.calls[0][0]).toBe(thread.id);
  });
});
