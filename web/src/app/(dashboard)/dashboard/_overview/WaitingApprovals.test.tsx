import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api-client";
import { makeApproval, NOW } from "@/test/fixtures";
import { AgentActivity } from "./AgentActivity";
import { WaitingApprovalsCard, WaitingApprovalsError, WaitingApprovalsList } from "./WaitingApprovals";

const now = new Date(NOW);

describe("WaitingApprovals", () => {
  it("lists what each customer is waiting on, with its risk", () => {
    render(
      <WaitingApprovalsCard>
        <WaitingApprovalsList approvals={[makeApproval({ risk: "medium" })]} now={now} />
      </WaitingApprovalsCard>,
    );
    expect(screen.getByRole("link", { name: "All approvals" })).toHaveAttribute("href", "/dashboard/approvals");
    const item = screen.getByRole("listitem");
    expect(within(item).getByRole("img", { name: "medium risk" })).toBeInTheDocument();
    expect(item).toHaveTextContent("Asked for a discount or an offer");
    expect(item).toHaveTextContent("Rohan Mehta · 12m ago");
  });

  it("shows at most five", () => {
    const many = Array.from({ length: 7 }, () => makeApproval());
    render(<WaitingApprovalsList approvals={many} now={now} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });

  it("says when nothing is waiting", () => {
    render(<WaitingApprovalsList approvals={[]} now={now} />);
    expect(screen.getByText("Nothing is waiting. All caught up.")).toBeInTheDocument();
  });

  it("shows why the approvals could not load", () => {
    render(<WaitingApprovalsError error={new ApiError(500, "Server error")} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't load the approvals");
  });
});

describe("AgentActivity", () => {
  it("marks its entries as sample data and links to traces", () => {
    render(<AgentActivity />);
    expect(screen.getByText("Sample data")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Traces" })).toHaveAttribute("href", "/dashboard/traces");
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });
});
