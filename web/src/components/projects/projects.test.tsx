import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Project } from "@/lib/types";

const actions = vi.hoisted(() => ({
  saveProjectAction: vi.fn(),
  setProjectActiveAction: vi.fn(),
  markProjectReviewedAction: vi.fn(),
  deleteProjectAction: vi.fn(),
  extractProjectsAction: vi.fn(),
}));
vi.mock("@/lib/actions", () => actions);

const { ProjectsView } = await import("./projects-view");

const project = (overrides: Partial<Project> = {}): Project => ({
  id: "p1",
  name: "Green Meadows",
  city: "Pune",
  locality: "Baner",
  status: "under_construction",
  possession: "Dec 2027",
  configurations: [
    { label: "2 BHK", carpetSqft: 650, priceMinInr: 4_500_000, priceMaxInr: 5_200_000 },
    { label: "3 BHK", carpetSqft: 980, priceMinInr: 11_900_000, priceMaxInr: null },
  ],
  highlights: ["5 min from Hinjewadi IT park"],
  investmentPoints: ["Rent around ₹22,000 a month"],
  isActive: true,
  priceMinInr: 4_500_000,
  priceMaxInr: 11_900_000,
  source: "manual",
  needsReview: false,
  sourceDocumentId: null,
  createdAt: "2026-12-08T08:00:00Z",
  updatedAt: "2026-12-08T08:00:00Z",
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  for (const action of Object.values(actions)) action.mockResolvedValue({ ok: true });
});

describe("ProjectsView", () => {
  it("shows each project's place, prices and selling points", () => {
    render(<ProjectsView projects={[project()]} />);
    const card = screen.getByRole("article", { name: "Green Meadows" });
    expect(within(card).getByText("Baner, Pune")).toBeInTheDocument();
    expect(within(card).getByText("Under construction")).toBeInTheDocument();
    expect(within(card).getByText("₹45 L – ₹52 L")).toBeInTheDocument();
    expect(within(card).getByText("₹1.19 Cr")).toBeInTheDocument();
    expect(within(card).getByText("980 sq ft")).toBeInTheDocument();
    expect(within(card).getByText("5 min from Hinjewadi IT park")).toBeInTheDocument();
    expect(within(card).getByText("Rent around ₹22,000 a month")).toBeInTheDocument();
    expect(within(card).getByText("Added by hand")).toBeInTheDocument();
    expect(screen.queryByText(/need checking|needs checking/)).not.toBeInTheDocument();
  });

  it("asks the owner to check a project found in a document before the AI suggests it", async () => {
    render(<ProjectsView projects={[project({ needsReview: true, source: "document" })]} />);
    expect(screen.getByRole("status")).toHaveTextContent("1 project found in your documents needs checking");
    const card = screen.getByRole("article", { name: "Green Meadows" });
    expect(within(card).getByText("Needs review")).toBeInTheDocument();
    expect(within(card).getByText("Found in a document")).toBeInTheDocument();
    await userEvent.click(within(card).getByRole("button", { name: /Details are right/ }));
    expect(actions.markProjectReviewedAction).toHaveBeenCalledWith("p1");
  });

  it("switches suggesting off and removes after confirming", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<ProjectsView projects={[project()]} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "AI can suggest it" }));
    expect(actions.setProjectActiveAction).toHaveBeenCalledWith("p1", false);
    await userEvent.click(screen.getByRole("button", { name: "Remove Green Meadows" }));
    expect(actions.deleteProjectAction).toHaveBeenCalledWith("p1");
  });

  it("edits a project with prices shown in lakh", async () => {
    render(<ProjectsView projects={[project()]} />);
    await userEvent.click(screen.getByRole("button", { name: /Edit/ }));
    const form = screen.getByRole("form", { name: "Edit Green Meadows" });
    const first = within(form).getByRole("group", { name: "Configuration 1" });
    const from = within(first).getByLabelText("From (lakh)");
    expect(from).toHaveValue("45");
    await userEvent.clear(from);
    await userEvent.type(from, "47");
    await userEvent.click(within(form).getByRole("button", { name: "Save" }));

    const [id, draft] = actions.saveProjectAction.mock.calls[0];
    expect(id).toBe("p1");
    expect(draft.configurations[0]).toMatchObject({ label: "2 BHK", priceMinLakh: "47", priceMaxLakh: "52" });
    expect(screen.queryByRole("form")).not.toBeInTheDocument(); // closed once saved
  });

  it("adds a project and keeps the form open with the reason when it can't be saved", async () => {
    actions.saveProjectAction.mockResolvedValue({ ok: false, error: "Which city is the project in?" });
    render(<ProjectsView projects={[]} />);
    expect(screen.getByText(/No projects yet/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Add project/ }));
    const form = screen.getByRole("form", { name: "Add a project" });
    await userEvent.type(within(form).getByLabelText("Project name"), "Skyline");
    await userEvent.type(within(form).getByLabelText("City"), "Pune");
    await userEvent.click(within(form).getByRole("button", { name: /Add a configuration/ }));
    expect(within(form).getAllByRole("group", { name: /^Configuration / })).toHaveLength(2);
    await userEvent.click(within(form).getByRole("button", { name: "Add project" }));
    expect(actions.saveProjectAction).toHaveBeenCalledWith(null, expect.objectContaining({ name: "Skyline" }));
    expect(within(form).getByRole("alert")).toHaveTextContent("Which city is the project in?");
  });

  it("finds projects in documents and says what it found", async () => {
    actions.extractProjectsAction.mockResolvedValue({
      ok: true,
      result: { created: ["Marina Bay"], updated: [], unchanged: [], detail: "Found 1 new project: Marina Bay." },
    });
    render(<ProjectsView projects={[]} />);
    await userEvent.click(screen.getByRole("button", { name: /Find projects in documents/ }));
    expect(await screen.findByText("Found 1 new project: Marina Bay.")).toBeInTheDocument();
  });
});
