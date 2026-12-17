import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VisitHours } from "@/lib/types";

const actions = vi.hoisted(() => ({ updateVisitHoursAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { VisitHoursForm, slotsPerDay } = await import("./visit-hours-form");

beforeEach(() => vi.clearAllMocks());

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
