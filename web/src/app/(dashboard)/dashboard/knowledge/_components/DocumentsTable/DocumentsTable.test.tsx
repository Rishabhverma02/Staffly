import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { KnowledgeDocument } from "@/lib/types";

const actions = vi.hoisted(() => ({ deleteDocumentAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { DocumentsTable } = await import("./DocumentsTable");
const { DeleteDocumentButton } = await import("./DeleteDocumentButton");

const NOW = "2026-12-08T10:00:00Z";
const doc = (overrides: Partial<KnowledgeDocument>): KnowledgeDocument => ({
  id: "d1",
  name: "Green Meadows brochure.pdf",
  kind: "pdf",
  status: "indexed",
  sizeBytes: 420 * 1024,
  chunkCount: 12,
  error: null,
  createdAt: "2026-12-08T08:00:00Z",
  ...overrides,
});

beforeEach(() => vi.clearAllMocks());

describe("DocumentsTable", () => {
  it("lists documents with status, size, passages and failures", () => {
    render(
      <DocumentsTable
        now={NOW}
        documents={[
          doc({}),
          doc({ id: "d2", name: "Price list.docx", kind: "docx", status: "failed", chunkCount: 0, error: "The embedding model failed (RuntimeError). Try uploading it again." }),
        ]}
      />,
    );
    expect(screen.getByText("2 documents ·", { exact: false })).toHaveTextContent("12 passages the AI can search");
    const [, first, second] = screen.getAllByRole("row");
    expect(within(first).getByText("Ready")).toBeInTheDocument();
    expect(within(first).getByText("420 KB")).toBeInTheDocument();
    expect(within(first).getByText("2h ago")).toBeInTheDocument();
    expect(within(second).getByText("Failed")).toBeInTheDocument();
    expect(within(second).getByText(/Try uploading it again/)).toBeInTheDocument();
    expect(within(second).getByText("—")).toBeInTheDocument();
  });

  it("explains what happens while the knowledge base is empty", () => {
    render(<DocumentsTable now={NOW} documents={[]} />);
    expect(screen.getByText(/a team member will confirm details/)).toBeInTheDocument();
  });
});

describe("DeleteDocumentButton", () => {
  it("asks before removing", async () => {
    actions.deleteDocumentAction.mockResolvedValue({ ok: true });
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    render(<DeleteDocumentButton documentId="d1" name="FAQ" />);
    const button = screen.getByRole("button", { name: "Remove FAQ" });
    await userEvent.click(button);
    expect(actions.deleteDocumentAction).not.toHaveBeenCalled();
    await userEvent.click(button);
    expect(actions.deleteDocumentAction).toHaveBeenCalledWith("d1");
    confirm.mockRestore();
  });
});
