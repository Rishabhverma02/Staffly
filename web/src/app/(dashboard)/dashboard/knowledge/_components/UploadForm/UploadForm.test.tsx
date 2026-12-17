import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({ uploadDocumentAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { UploadForm } = await import("./UploadForm");

beforeEach(() => vi.clearAllMocks());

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
