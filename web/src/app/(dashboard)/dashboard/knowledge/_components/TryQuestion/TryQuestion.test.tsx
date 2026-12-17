import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({ searchKnowledgeAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { TryQuestion } = await import("./TryQuestion");

beforeEach(() => vi.clearAllMocks());

describe("TryQuestion", () => {
  it("shows the passages the AI would read", async () => {
    actions.searchKnowledgeAction.mockResolvedValue({
      ok: true,
      result: {
        detail: "Found 1 passage in Price list.docx · meaning + keywords · gemini-embedding-001",
        passages: [{ documentId: "d2", documentName: "Price list.docx", text: "Covered parking: Rs 3 lakh extra.", score: 0.03 }],
      },
    });
    render(<TryQuestion />);
    await userEvent.type(screen.getByLabelText("A customer's question"), "Parking ka kitna?");
    await userEvent.click(screen.getByRole("button", { name: /Search/ }));

    const region = await screen.findByRole("region", { name: "What the AI would read" });
    expect(within(region).getByText(/^Found 1 passage/)).toBeInTheDocument();
    expect(within(region).getByText("[1] Price list.docx")).toBeInTheDocument();
    expect(within(region).getByText("Covered parking: Rs 3 lakh extra.")).toBeInTheDocument();
  });
});
