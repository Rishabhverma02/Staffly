import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({ createLeadAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { AddLead } = await import("./AddLead");

beforeEach(() => vi.clearAllMocks());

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

  it("closes with Escape or the close button", async () => {
    render(<AddLead />);
    const toggle = screen.getByRole("button", { name: "Add lead" });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("form")).not.toBeInTheDocument();

    await userEvent.click(toggle);
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});
