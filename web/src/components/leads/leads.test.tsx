import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeLead, NOW } from "@/test/fixtures";

const actions = vi.hoisted(() => ({ createLeadAction: vi.fn(), updateLeadStageAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);
vi.mock("next/form", () => ({ default: (props: React.ComponentProps<"form">) => <form {...props} /> }));

const { AddLead } = await import("./add-lead");
const { LeadsView, qualificationSummary } = await import("./leads-view");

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

  it("summarises qualification in template order", () => {
    const lead = makeLead({ qualification: { purpose: "Investment", budget: "₹60L", location: "Wakad" } });
    expect(qualificationSummary(lead)).toBe("₹60L · Wakad · Investment");
    expect(qualificationSummary(makeLead())).toBe("Not qualified yet");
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

describe("AddLead", () => {
  async function openAndFill() {
    render(<AddLead />);
    await userEvent.click(screen.getByRole("button", { name: "Add lead" }));
    await userEvent.type(screen.getByLabelText("Name"), "Rohan");
    await userEvent.type(screen.getByLabelText("Phone"), "98765 43210");
    await userEvent.selectOptions(screen.getByLabelText("Source"), "Referral");
  }

  it("sends the form and closes on success", async () => {
    actions.createLeadAction.mockResolvedValue({ ok: true });
    await openAndFill();
    await userEvent.click(within(screen.getByRole("form")).getByRole("button", { name: "Add lead" }));

    const data = actions.createLeadAction.mock.calls[0][1] as FormData;
    expect(Object.fromEntries(data)).toMatchObject({ name: "Rohan", phone: "98765 43210", source: "Referral" });
    expect(await screen.findByRole("button", { name: "Add lead" })).toBeInTheDocument();
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  it("shows the API's error and keeps what was typed", async () => {
    actions.createLeadAction.mockResolvedValue({ ok: false, error: "A lead with this phone number already exists" });
    await openAndFill();
    await userEvent.click(within(screen.getByRole("form")).getByRole("button", { name: "Add lead" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("already exists");
    expect(screen.getByLabelText("Phone")).toHaveValue("98765 43210");
  });
});
