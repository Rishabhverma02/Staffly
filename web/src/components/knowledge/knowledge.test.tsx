import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { KnowledgeDocument } from "@/lib/types";

const actions = vi.hoisted(() => ({
  uploadDocumentAction: vi.fn(),
  addTextDocumentAction: vi.fn(),
  deleteDocumentAction: vi.fn(),
  searchKnowledgeAction: vi.fn(),
}));
vi.mock("@/lib/actions", () => actions);

const { DocumentsTable } = await import("./documents-table");
const { AddTextForm, DeleteDocumentButton, TryQuestion, UploadForm } = await import("./knowledge-controls");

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

describe("UploadForm", () => {
  it("uploads the chosen file", async () => {
    actions.uploadDocumentAction.mockResolvedValue({ ok: true, projectsFound: [] });
    render(<UploadForm />);
    const upload = screen.getByRole("button", { name: /Upload/ });
    expect(upload).toBeDisabled();

    await userEvent.upload(screen.getByLabelText(/Drop a brochure/), new File(["FAQ"], "faq.txt", { type: "text/plain" }));
    expect(screen.getByText("faq.txt")).toBeInTheDocument();
    await userEvent.click(upload);

    const sent = actions.uploadDocumentAction.mock.calls[0][1] as FormData;
    expect((sent.get("file") as File).name).toBe("faq.txt");
    expect(await screen.findByRole("status")).toHaveTextContent("Added. The AI can use it from the next message.");
  });

  it("names the projects found in the file and links to checking them", async () => {
    actions.uploadDocumentAction.mockResolvedValue({ ok: true, projectsFound: ["Green Meadows", "Marina Bay"] });
    render(<UploadForm />);
    await userEvent.upload(screen.getByLabelText(/Drop a brochure/), new File(["%PDF"], "brochure.pdf"));
    await userEvent.click(screen.getByRole("button", { name: /Upload/ }));
    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("Found 2 projects in it: Green Meadows, Marina Bay.");
    expect(within(status).getByRole("link", { name: "Check the details" })).toHaveAttribute("href", "/dashboard/projects");
  });

  it("stops a file over 10 MB before uploading", async () => {
    render(<UploadForm />);
    await userEvent.upload(screen.getByLabelText(/Drop a brochure/), new File([new Uint8Array(11 * 1024 * 1024)], "big.pdf"));
    expect(screen.getByRole("alert")).toHaveTextContent("larger than 10 MB");
    expect(screen.getByRole("button", { name: /Upload/ })).toBeDisabled();
  });

  it("shows why the API refused a file", async () => {
    actions.uploadDocumentAction.mockResolvedValue({ ok: false, error: "No text was found in the file." });
    render(<UploadForm />);
    await userEvent.upload(screen.getByLabelText(/Drop a brochure/), new File(["%PDF"], "scan.pdf"));
    await userEvent.click(screen.getByRole("button", { name: /Upload/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No text was found in the file.");
  });
});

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
