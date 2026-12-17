import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeLead, NOW } from "@/test/fixtures";

const actions = vi.hoisted(() => ({ updateLeadStageAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);
vi.mock("next/form", () => ({ default: (props: React.ComponentProps<"form">) => <form {...props} /> }));

const { LeadsView } = await import("./LeadsView");

beforeEach(() => vi.clearAllMocks());

describe("LeadsView", () => {
  const leads = [
    makeLead({ name: "Rohan Mehta", stage: "visit_booked", qualification: { budget: "₹85L", config: "3 BHK" } }),
    makeLead({ name: "Priya Nair", stage: "visit_booked" }),
    makeLead({ name: null, phone: "+919000000001", stage: "new" }),
    makeLead({ name: "Deepa Joshi", stage: "lost" }),
  ];

  it("groups leads into pipeline columns, without lost leads", () => {
    render(<LeadsView leads={leads} total={4} now={NOW} />);
    const visits = screen.getByRole("region", { name: "Visit booked" });
    expect(within(visits).getByText("Rohan Mehta")).toBeInTheDocument();
    expect(within(visits).getByText("Priya Nair")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "New" })).getByText("+91 90000 00001")).toBeInTheDocument();
    expect(screen.queryByText("Deepa Joshi")).not.toBeInTheDocument();
    expect(within(visits).getAllByText("4m ago")).toHaveLength(2);
  });

  it("switches to a table that includes every lead, with a stage picker per row", async () => {
    render(<LeadsView leads={leads} total={4} now={NOW} />);
    await userEvent.click(screen.getByRole("button", { name: /Table/ }));
    expect(screen.getAllByRole("row")).toHaveLength(5); // header + 4
    expect(screen.getByRole("combobox", { name: "Stage for Deepa Joshi" })).toHaveValue("lost");
    expect(screen.getByRole("cell", { name: "₹85L · 3 BHK" })).toBeInTheDocument();
  });

  it("says when only part of the list is shown", () => {
    render(<LeadsView leads={leads} total={250} now={NOW} />);
    expect(screen.getByText("Showing 4 of 250 leads")).toBeInTheDocument();
  });

  it("has friendly empty states", () => {
    const { rerender } = render(<LeadsView leads={[]} total={0} now={NOW} />);
    expect(screen.getByText(/No leads yet/)).toBeInTheDocument();
    rerender(<LeadsView leads={[]} total={0} query="zzz" now={NOW} />);
    expect(screen.getByText("No leads match “zzz”.")).toBeInTheDocument();
  });
});

describe("StageSelect (in the table)", () => {
  it("saves the new stage, and puts the old one back if the API refuses", async () => {
    actions.updateLeadStageAction.mockResolvedValue({ ok: false, error: "Lead not found" });
    const lead = makeLead({ name: "Rohan", stage: "new" });
    render(<LeadsView leads={[lead]} total={1} now={NOW} />);
    await userEvent.click(screen.getByRole("button", { name: /Table/ }));

    const select = screen.getByRole("combobox", { name: "Stage for Rohan" });
    await userEvent.selectOptions(select, "won");

    expect(actions.updateLeadStageAction).toHaveBeenCalledWith(lead.id, "won");
    expect(await screen.findByRole("alert")).toHaveTextContent("Lead not found");
    expect(select).toHaveValue("new");
  });
});
