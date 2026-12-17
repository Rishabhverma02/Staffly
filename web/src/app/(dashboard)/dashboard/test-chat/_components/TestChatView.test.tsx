import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeConversation, makeLead, makeMessage, makeRun, NOW } from "@/test/fixtures";

const actions = vi.hoisted(() => ({
  startTestChatAction: vi.fn(),
  sendTestMessageAction: vi.fn(),
  deleteTestChatAction: vi.fn(),
  setConversationStatusAction: vi.fn(),
  sendReplyAction: vi.fn(),
}));
vi.mock("@/lib/actions", () => actions);

const { TestChatView } = await import("./TestChatView");
const { LastRun } = await import("./LastRun");
const { Learned } = await import("./Learned");

beforeEach(() => vi.clearAllMocks());

const run = makeRun();
const chat = makeConversation({
  channel: "web",
  status: "ai_handling",
  messages: [
    makeMessage({ text: "Baner 3BHK price?" }),
    makeMessage({ role: "agent", agent: "sales", text: "3 BHK starts at ₹1.2 Cr.", traceId: run.id }),
  ],
});

describe("TestChatView", () => {
  it("invites you to start when there are no test chats", async () => {
    actions.startTestChatAction.mockResolvedValue({ ok: false, error: "Database is down" });
    render(<TestChatView chats={[]} selected={null} lastRun={null} now={NOW} />);
    await userEvent.click(screen.getByRole("button", { name: /New test chat/ }));
    expect(actions.startTestChatAction).toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent("Database is down");
  });

  it("shows your messages on the right and links the AI's reply to its trace", () => {
    render(<TestChatView chats={[chat]} selected={chat} lastRun={run} now={NOW} />);
    const messages = within(screen.getByRole("list", { name: "Messages" })).getAllByRole("listitem");
    expect(messages[0]).toHaveAttribute("data-side", "right"); // the customer: you
    expect(messages[1]).toHaveAttribute("data-side", "left"); // the AI
    expect(within(messages[1]).getByRole("link", { name: "Trace" })).toHaveAttribute("href", `/dashboard/traces?t=${run.id}`);
    // The side panel shows from 1280px; jsdom is 1024px wide and applies that CSS, so include hidden elements.
    expect(screen.getByRole("link", { name: /Open the full trace/, hidden: true })).toHaveAttribute(
      "href",
      `/dashboard/traces?t=${run.id}`,
    );
    expect(screen.getByRole("link", { name: /Test chat 1/ })).toHaveAttribute("aria-current", "true");
  });

  it("says why the AI is quiet when a person has the chat", () => {
    const paused = { ...chat, status: "human_handling" as const };
    render(<TestChatView chats={[paused]} selected={paused} lastRun={null} now={NOW} />);
    expect(screen.getByText(/You took over this chat/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Hand back to AI/ })).toBeInTheDocument();
  });

  it("deletes the open chat", async () => {
    actions.deleteTestChatAction.mockResolvedValue({ ok: true });
    render(<TestChatView chats={[chat]} selected={chat} lastRun={run} now={NOW} />);
    await userEvent.click(screen.getByRole("button", { name: /Delete/ }));
    expect(actions.deleteTestChatAction).toHaveBeenCalledWith(chat.id);
  });
});

describe("LastRun", () => {
  it("explains itself before the first message", () => {
    render(<LastRun run={null} />);
    expect(screen.getByText(/After you send a message/)).toBeInTheDocument();
  });

  it("summarises the steps of the last run", () => {
    render(<LastRun run={run} />);
    const steps = within(screen.getByRole("list", { name: "Steps" })).getAllByRole("listitem");
    expect(steps).toHaveLength(3);
    expect(screen.getByText("intent=pricing")).toBeInTheDocument();
  });
});

describe("Learned", () => {
  it("shows the answers, stage and score the AI saved", () => {
    render(<Learned lead={makeLead({ stage: "qualified", score: "hot", qualification: { budget: "1.2 Cr", location: "Baner" } })} />);
    const panel = screen.getByRole("region", { name: "What the AI learned" });
    expect(within(panel).getByText("1.2 Cr")).toBeInTheDocument();
    expect(within(panel).getByText("Baner")).toBeInTheDocument();
    expect(within(panel).getAllByText("Not yet")).toHaveLength(4); // configuration, timeline, purpose, interest
    expect(within(panel).getByText("Qualified")).toBeInTheDocument();
    expect(within(panel).getByText("Hot")).toBeInTheDocument();
  });

  it("shows the projects the customer was interested in", () => {
    render(<Learned lead={makeLead({ interests: ["Green Meadows", "Skyline Towers"] })} />);
    const panel = screen.getByRole("region", { name: "What the AI learned" });
    expect(within(panel).getByText("Green Meadows, Skyline Towers")).toBeInTheDocument();
  });
});
