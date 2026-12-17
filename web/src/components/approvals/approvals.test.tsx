import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Approval } from "@/lib/types";

const actions = vi.hoisted(() => ({
  sendReplyAction: vi.fn(),
  answerAction: vi.fn(),
  dismissAction: vi.fn(),
  takeOverAction: vi.fn(),
}));
vi.mock("@/lib/actions", () => actions);

const { ApprovalQueue } = await import("./approval-queue");
const { TeamQuestion } = await import("@/app/(dashboard)/dashboard/test-chat/_components/TeamQuestion");

const now = "2026-12-09T10:00:00Z";
const question: Approval = {
  id: "a1",
  kind: "discount",
  risk: "high",
  status: "pending",
  decision: null,
  summary: "Asked for a discount or an offer",
  question: "Kuch discount milega?",
  draft: "Main team se best offer check karke batati hoon.",
  finalText: null,
  leadId: "l1",
  leadName: "Rohan Mehta",
  isTest: false,
  conversationId: "c1",
  context: [
    { role: "customer", text: "Kuch discount milega?", createdAt: "2026-12-09T09:58:00Z" },
    { role: "agent", text: "Main team se best offer check karke batati hoon.", createdAt: "2026-12-09T09:58:05Z" },
  ],
  createdAt: "2026-12-09T09:58:00Z",
  decidedAt: null,
};

beforeEach(() => vi.clearAllMocks());

describe("ApprovalQueue", () => {
  it("shows what they asked, what the AI told them, and an empty answer box", () => {
    render(<ApprovalQueue pending={[question]} decided={[]} now={now} />);
    expect(screen.getByText("Asked for a discount or an offer")).toBeInTheDocument();
    const chat = within(screen.getByRole("list", { name: "The chat so far" }));
    expect(chat.getByText("Kuch discount milega?")).toBeInTheDocument();
    expect(chat.getByText(question.draft)).toBeInTheDocument();
    expect(screen.getByText(/The AI told them the team will get back to them/)).toBeInTheDocument();
    const box = screen.getByLabelText("Your answer");
    expect(box).toHaveValue("");
    expect(box).toHaveAttribute("placeholder", expect.stringMatching(/10% off/));
    expect(screen.getByRole("button", { name: "Send answer" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "Rohan Mehta" })).toHaveAttribute("href", "/dashboard/inbox?c=c1");
  });

  it("sends the team's answer with the button or Enter", async () => {
    actions.answerAction.mockResolvedValue({ ok: true });
    render(<ApprovalQueue pending={[question]} decided={[]} now={now} />);
    const box = screen.getByLabelText("Your answer");
    await userEvent.type(box, "10% off for the first 10 buyers");
    await userEvent.click(screen.getByRole("button", { name: "Send answer" }));
    expect((actions.answerAction.mock.calls[0][2] as FormData).get("answer")).toBe("10% off for the first 10 buyers");
    await userEvent.type(box, "{Enter}");
    expect(actions.answerAction).toHaveBeenCalledTimes(2);
  });

  it("shows errors", async () => {
    actions.answerAction.mockResolvedValue({ ok: false, error: "This question was already dealt with" });
    render(<ApprovalQueue pending={[question]} decided={[]} now={now} />);
    await userEvent.type(screen.getByLabelText("Your answer"), "Hi{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("This question was already dealt with");
  });

  it("takes over, or needs no answer", async () => {
    actions.takeOverAction.mockResolvedValue({ ok: true });
    actions.dismissAction.mockResolvedValue({ ok: true });
    render(<ApprovalQueue pending={[question]} decided={[]} now={now} />);
    await userEvent.click(screen.getByRole("button", { name: "Take over" }));
    expect(actions.takeOverAction).toHaveBeenCalledWith("a1");
    await userEvent.click(screen.getByRole("button", { name: "No answer needed" }));
    expect(actions.dismissAction).toHaveBeenCalledWith("a1");
  });

  it("shows the question with the team's answer once decided, linked to the chat", () => {
    const answered: Approval = {
      ...question,
      status: "approved",
      decision: "answered",
      finalText: "10% off for the first 10 buyers",
      decidedAt: now,
    };
    render(<ApprovalQueue pending={[]} decided={[answered]} now={now} />);
    expect(screen.getByText("All caught up. No customer is waiting on you.")).toBeInTheDocument();
    expect(screen.getByText("Answered")).toBeInTheDocument();
    expect(screen.getByText("Kuch discount milega?")).toBeInTheDocument();
    expect(screen.getByText("10% off for the first 10 buyers")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Rohan Mehta" })).toHaveAttribute("href", "/dashboard/inbox?c=c1");
  });
});

describe("TeamQuestion", () => {
  it("tells the tester the question went to the team", () => {
    render(
      <ol>
        <TeamQuestion approval={{ ...question, isTest: true }} />
      </ol>,
    );
    expect(screen.getByText(/Asked the team: asked for a discount or an offer/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Answer it in Approvals" })).toHaveAttribute("href", "/dashboard/approvals");
  });
});
