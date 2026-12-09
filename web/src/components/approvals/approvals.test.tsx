import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Approval } from "@/lib/types";

const actions = vi.hoisted(() => ({
  approveAction: vi.fn(),
  rewriteAction: vi.fn(),
  takeOverAction: vi.fn(),
  setReplyReviewAction: vi.fn(),
}));
vi.mock("@/lib/actions", () => actions);

const { ApprovalQueue } = await import("./approval-queue");
const { ReplyReviewForm } = await import("@/components/settings/reply-review-form");
const { HeldReply, LastRun } = await import("@/components/test-chat/test-chat-view");

const now = "2026-12-09T10:00:00Z";
const held: Approval = {
  id: "a1",
  kind: "discount",
  risk: "high",
  status: "pending",
  decision: null,
  summary: "Asked for a discount or a better price",
  reason: "Sensitive replies wait for your approval (Settings â†’ Reply review).",
  requestedBy: "sales",
  draft: "Main team se best offer check karke batati hoon.",
  finalText: null,
  note: null,
  visit: "Book a visit Fri 11 Dec, 3:00 pm at Sunrise Residency",
  leadId: "l1",
  leadName: "Rohan Mehta",
  isTest: false,
  conversationId: "c1",
  context: [{ role: "customer", text: "Kuch discount milega?", createdAt: "2026-12-09T09:58:00Z" }],
  createdAt: "2026-12-09T09:58:00Z",
  decidedAt: null,
};

beforeEach(() => vi.clearAllMocks());

describe("ApprovalQueue", () => {
  it("shows the chat, the AI's draft and what sending also does", () => {
    render(<ApprovalQueue pending={[held]} decided={[]} now={now} />);
    expect(screen.getByText("Asked for a discount or a better price")).toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "The chat so far" })).getByText("Kuch discount milega?")).toBeInTheDocument();
    expect(screen.getByLabelText(/The AI's reply/)).toHaveValue(held.draft);
    expect(screen.getByText(held.visit!)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Rohan Mehta" })).toHaveAttribute("href", "/inbox?c=c1");
  });

  it("approves as written, or sends the team's version", async () => {
    actions.approveAction.mockResolvedValue({ ok: true });
    render(<ApprovalQueue pending={[held]} decided={[]} now={now} />);
    await userEvent.click(screen.getByRole("button", { name: "Approve & send" }));
    expect(actions.approveAction).toHaveBeenCalledTimes(1);

    const box = screen.getByLabelText(/The AI's reply/);
    await userEvent.clear(box);
    await userEvent.type(box, "We can offer 1% this month.");
    await userEvent.click(screen.getByRole("button", { name: "Send my version" }));
    const form = actions.approveAction.mock.calls[1][3] as FormData;
    expect(form.get("text")).toBe("We can offer 1% this month.");
  });

  it("asks the AI to rewrite with a note, and shows errors", async () => {
    actions.rewriteAction.mockResolvedValue({ ok: false, error: "This draft was already decided" });
    render(<ApprovalQueue pending={[held]} decided={[]} now={now} />);
    await userEvent.click(screen.getByRole("button", { name: "Ask the AI to rewrite" }));
    await userEvent.type(screen.getByLabelText("What should the AI change?"), "Offer 1%");
    await userEvent.click(screen.getByRole("button", { name: "Rewrite" }));
    expect((actions.rewriteAction.mock.calls[0][2] as FormData).get("note")).toBe("Offer 1%");
    expect(await screen.findByRole("alert")).toHaveTextContent("This draft was already decided");
  });

  it("takes over", async () => {
    actions.takeOverAction.mockResolvedValue({ ok: true });
    render(<ApprovalQueue pending={[held]} decided={[]} now={now} />);
    await userEvent.click(screen.getByRole("button", { name: "Take over" }));
    expect(actions.takeOverAction).toHaveBeenCalledWith("a1");
  });

  it("shows the correction for an edited reply, and when nothing waits", () => {
    const edited: Approval = {
      ...held,
      status: "approved",
      decision: "edited",
      finalText: "We can offer 1% this month.",
      decidedAt: now,
    };
    render(<ApprovalQueue pending={[]} decided={[edited]} now={now} />);
    expect(screen.getByText("All caught up. No reply is waiting.")).toBeInTheDocument();
    expect(screen.getByText("Edited & sent")).toBeInTheDocument();
    expect(screen.getByText("We can offer 1% this month.")).toBeInTheDocument();
  });
});

describe("ReplyReviewForm", () => {
  it("saves the chosen mode", async () => {
    actions.setReplyReviewAction.mockResolvedValue({ ok: true });
    render(<ReplyReviewForm mode="sensitive" />);
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    await userEvent.click(screen.getByRole("radio", { name: /^Every reply/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(actions.setReplyReviewAction).toHaveBeenCalledWith("all");
  });
});

describe("HeldReply", () => {
  it("tells the tester the reply waits for approval", () => {
    render(
      <ol>
        <HeldReply approval={{ ...held, isTest: true }} />
      </ol>,
    );
    expect(screen.getByText(/Waiting for approval/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Review it in Approvals" })).toHaveAttribute("href", "/approvals");
  });
});

describe("LastRun", () => {
  it("says the reply is waiting, not replied, when it was held", () => {
    const run = {
      id: "r1", conversationId: "c1", status: "ok", intent: "negotiate", agent: "sales", totalMs: 1200,
      steps: [], costInr: 0.02, error: null, createdAt: now, leadName: "Test customer", customerMessage: "Discount?",
    } as unknown as Parameters<typeof LastRun>[0]["run"];
    const { rerender } = render(<LastRun run={run} held />);
    expect(screen.getByText("Waiting for approval")).toBeInTheDocument();
    rerender(<LastRun run={run} />);
    expect(screen.queryByText("Waiting for approval")).not.toBeInTheDocument();
  });
});
