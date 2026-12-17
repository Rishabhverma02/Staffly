import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({ addTextDocumentAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { AddTextForm } = await import("./AddTextForm");

beforeEach(() => vi.clearAllMocks());

describe("AddTextForm", () => {
  it("keeps the text when adding fails", async () => {
    actions.addTextDocumentAction.mockResolvedValue({ ok: false, error: "The request failed (HTTP 500)." });
    render(<AddTextForm />);
    await userEvent.type(screen.getByLabelText("Title"), "FAQ");
    await userEvent.type(screen.getByLabelText("Text"), "Loan available");
    await userEvent.click(screen.getByRole("button", { name: "Add text" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 500");
    expect(screen.getByLabelText("Text")).toHaveValue("Loan available");
    const sent = actions.addTextDocumentAction.mock.calls[0][1] as FormData;
    expect([sent.get("name"), sent.get("text")]).toEqual(["FAQ", "Loan available"]);
  });
});
