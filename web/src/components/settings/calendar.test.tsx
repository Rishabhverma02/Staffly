import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CalendarStatus } from "@/lib/types";

const actions = vi.hoisted(() => ({ connectCalendarAction: vi.fn(), disconnectCalendarAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { CalendarConnection } = await import("./calendar-connection");

const notConnected: CalendarStatus = {
  configured: true,
  connected: false,
  account: null,
  calendarId: null,
  lastError: null,
  lastSyncedAt: null,
};
const connected: CalendarStatus = {
  ...notConnected,
  connected: true,
  account: "owner@sharma.in",
  calendarId: "primary",
  lastSyncedAt: new Date().toISOString(),
};

beforeEach(() => vi.clearAllMocks());

describe("CalendarConnection", () => {
  it("explains the server setup when Google isn't configured", () => {
    render(<CalendarConnection status={{ ...notConnected, configured: false }} />);
    expect(screen.getByText(/GOOGLE_CLIENT_ID/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("connects through Google's sign-in, and shows why it couldn't", async () => {
    actions.connectCalendarAction.mockResolvedValue({ ok: false, error: "Google Calendar isn't set up" });
    render(<CalendarConnection status={notConnected} />);
    await userEvent.click(screen.getByRole("button", { name: "Connect Google Calendar" }));
    expect(actions.connectCalendarAction).toHaveBeenCalled();
    expect(await screen.findByRole("alert")).toHaveTextContent("Google Calendar isn't set up");
  });

  it("shows the outcome when Google sends the owner back", () => {
    const { rerender } = render(<CalendarConnection status={connected} outcome={{ ok: true, copied: 2 }} />);
    expect(screen.getByRole("status")).toHaveTextContent("2 upcoming site visits copied");
    rerender(<CalendarConnection status={notConnected} outcome={{ ok: false, reason: "You cancelled the Google sign-in" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't connect: You cancelled the Google sign-in");
  });

  it("shows the connected account and disconnects after asking", async () => {
    actions.disconnectCalendarAction.mockResolvedValue({ ok: true });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<CalendarConnection status={connected} />);
    expect(screen.getByText(/owner@sharma.in/)).toBeInTheDocument();
    expect(screen.getByText(/Last copied/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Disconnect" }));
    expect(actions.disconnectCalendarAction).toHaveBeenCalled();
    confirm.mockRestore();
  });

  it("shows a sync problem with a way to fix it", async () => {
    actions.connectCalendarAction.mockResolvedValue({ ok: true });
    render(
      <CalendarConnection
        status={{ ...connected, lastError: "Copying a visit: Google signed Staffly out of the calendar: connect it again" }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Google signed Staffly out");
    await userEvent.click(screen.getByRole("button", { name: "Connect again" }));
    expect(actions.connectCalendarAction).toHaveBeenCalled();
  });
});
