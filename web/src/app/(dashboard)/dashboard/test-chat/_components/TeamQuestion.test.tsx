import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Approval } from "@/lib/types";
import { TeamQuestion } from "./TeamQuestion";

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
