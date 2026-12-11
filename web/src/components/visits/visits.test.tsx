import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Booking, VisitHours } from "@/lib/types";

const actions = vi.hoisted(() => ({
  loadAvailabilityAction: vi.fn(),
  rescheduleVisitAction: vi.fn(),
  setVisitStatusAction: vi.fn(),
  updateVisitHoursAction: vi.fn(),
}));
vi.mock("@/lib/actions", () => actions);

const { VisitsView } = await import("./visits-view");
const { VisitHoursForm, slotsPerDay } = await import("@/components/settings/visit-hours-form");

const NOW = "2026-12-08T04:30:00Z"; // Tue 8 Dec, 10:00 in India

function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: "b1",
    leadId: "l1",
    leadName: "Rohan Mehta",
    leadPhone: "+919812345678",
    conversationId: "c1",
    projectId: "p1",
    projectName: "Green Meadows",
    startsAt: "2026-12-09T05:30:00Z", // tomorrow 11:00
    endsAt: "2026-12-09T06:30:00Z",
    status: "confirmed",
    bookedBy: "ai",
    note: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

beforeEach(() => vi.clearAllMocks());

describe("VisitsView", () => {
  it("says what happens when there are no visits", () => {
    render(<VisitsView visits={[]} now={NOW} />);
    expect(screen.getByText(/the AI books it and it shows here/)).toBeInTheDocument();
  });

  it("shows visits by day, with the project and a link to the chat", () => {
    render(<VisitsView visits={[booking()]} now={NOW} />);
    const day = screen.getByRole("region", { name: "Tomorrow · Wed 9 Dec" });
    const row = within(day).getByRole("listitem", { name: "11:00 am Rohan Mehta" });
    expect(within(row).getByText(/Green Meadows/)).toBeInTheDocument();
    expect(within(row).getByText(/booked by the AI/)).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: /Open the chat/ })).toHaveAttribute("href", "/dashboard/inbox?c=c1");
    expect(within(row).queryByRole("button", { name: /Done/ })).not.toBeInTheDocument(); // not started yet
  });

  it("moves a visit to a free time and lets the AI tell the customer", async () => {
    actions.loadAvailabilityAction.mockResolvedValue({
      ok: true,
      availability: { hours: "every day", slots: [{ slot: "2026-12-10 12:00", label: "Thu 10 Dec, 12:00 pm" }] },
    });
    actions.rescheduleVisitAction.mockResolvedValue({ ok: true });
    render(<VisitsView visits={[booking()]} now={NOW} />);

    await userEvent.click(screen.getByRole("button", { name: /Reschedule/ }));
    const select = await screen.findByLabelText("New time");
    await screen.findByRole("option", { name: "Thu 10 Dec, 12:00 pm" });
    await userEvent.selectOptions(select, "2026-12-10 12:00");
    await userEvent.click(screen.getByRole("button", { name: "Move visit" }));

    expect(actions.rescheduleVisitAction).toHaveBeenCalledWith("b1", "2026-12-10 12:00", true);
    expect(screen.queryByRole("form", { name: "Choose a new time" })).not.toBeInTheDocument();
  });

  it("shows why a visit couldn't be moved", async () => {
    actions.loadAvailabilityAction.mockResolvedValue({
      ok: true,
      availability: { hours: "every day", slots: [{ slot: "2026-12-10 12:00", label: "Thu 10 Dec, 12:00 pm" }] },
    });
    actions.rescheduleVisitAction.mockResolvedValue({ ok: false, error: "That time is no longer free." });
    render(<VisitsView visits={[booking()]} now={NOW} />);

    await userEvent.click(screen.getByRole("button", { name: /Reschedule/ }));
    await screen.findByRole("option", { name: "Thu 10 Dec, 12:00 pm" });
    await userEvent.selectOptions(screen.getByLabelText("New time"), "2026-12-10 12:00");
    await userEvent.click(screen.getByLabelText("AI tells the customer"));
    await userEvent.click(screen.getByRole("button", { name: "Move visit" }));

    expect(actions.rescheduleVisitAction).toHaveBeenCalledWith("b1", "2026-12-10 12:00", false);
    expect(await screen.findByRole("alert")).toHaveTextContent("That time is no longer free.");
  });

  it("cancels after asking, and the AI tells the customer", async () => {
    actions.setVisitStatusAction.mockResolvedValue({ ok: true });
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<VisitsView visits={[booking()]} now={NOW} />);
    const cancel = screen.getByRole("button", { name: "Cancel the visit with Rohan Mehta" });

    await userEvent.click(cancel);
    expect(actions.setVisitStatusAction).not.toHaveBeenCalled();
    await userEvent.click(cancel);
    expect(actions.setVisitStatusAction).toHaveBeenCalledWith("b1", "cancelled", true);
    confirm.mockRestore();
  });

  it("marks a visit that has started as done or a no-show", async () => {
    actions.setVisitStatusAction.mockResolvedValue({ ok: true });
    render(<VisitsView visits={[booking({ startsAt: "2026-12-08T03:30:00Z" })]} now={NOW} />);
    expect(screen.queryByRole("button", { name: /Reschedule/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /No-show/ }));
    expect(actions.setVisitStatusAction).toHaveBeenCalledWith("b1", "no_show");
  });

  it("shows finished visits without actions", () => {
    render(<VisitsView visits={[booking({ status: "cancelled", bookedBy: "team" })]} now={NOW} past />);
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.getByText(/booked by the team/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("VisitHoursForm", () => {
  const hours: VisitHours = {
    days: [0, 1, 2, 3, 4, 5, 6],
    start: "10:00",
    end: "19:00",
    slotMinutes: 60,
    visitsPerSlot: 1,
    noticeHours: 2,
    daysAhead: 14,
    timezone: "Asia/Kolkata",
  };

  it("counts the slots in a day", () => {
    expect(slotsPerDay(hours)).toBe(9);
    expect(slotsPerDay({ start: "10:00", end: "10:30", slotMinutes: 60 })).toBe(0);
  });

  it("saves changed days and times", async () => {
    actions.updateVisitHoursAction.mockResolvedValue({ ok: true });
    render(<VisitHoursForm hours={hours} booking="site visit" />);
    const save = screen.getByRole("button", { name: "Save visit hours" });
    expect(save).toBeDisabled();
    expect(screen.getByText(/9 site visit slots a day, 1 at a time/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Sun", pressed: true }));
    await userEvent.selectOptions(screen.getByLabelText("Each site visit"), "90");
    await userEvent.click(save);

    expect(actions.updateVisitHoursAction).toHaveBeenCalledWith({ ...hours, days: [0, 1, 2, 3, 4, 5], slotMinutes: 90 });
    expect(await screen.findByRole("status")).toHaveTextContent("Saved");
  });

  it("shows the API's error", async () => {
    actions.updateVisitHoursAction.mockResolvedValue({ ok: false, error: "The day must be at least one slot long." });
    render(<VisitHoursForm hours={hours} booking="site visit" />);
    await userEvent.click(screen.getByRole("button", { name: "Mon" }));
    await userEvent.click(screen.getByRole("button", { name: "Save visit hours" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("at least one slot long");
  });
});
