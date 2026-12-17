import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeRun, NOW } from "@/test/fixtures";
import { RunDetail } from "./RunDetail";
import { TraceViewer } from "./TraceViewer";

describe("TraceViewer", () => {
  it("points to the test chat when there are no runs yet", () => {
    render(<TraceViewer runs={[]} selected={null} now={NOW} />);
    expect(screen.getByText(/No agent runs yet/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "test chat" })).toHaveAttribute("href", "/dashboard/test-chat");
  });

  it("lists runs as links and marks the selected one", () => {
    const a = makeRun({ leadName: "Rohan Mehta" });
    const b = makeRun({ leadName: "Imran Shaikh", status: "blocked", intent: null });
    render(<TraceViewer runs={[a, b]} selected={b} now={NOW} />);

    const list = screen.getByRole("list", { name: "Agent runs" });
    const links = within(list).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual([`/dashboard/traces?t=${a.id}`, `/dashboard/traces?t=${b.id}`]);
    expect(links[1]).toHaveAttribute("aria-current", "true");
    expect(links[0]).not.toHaveAttribute("aria-current");
    expect(within(links[0]).getByText("3m ago · 40ms · pricing")).toBeInTheDocument();
  });
});

describe("RunDetail", () => {
  it("shows what the customer said, the reply and every step", () => {
    render(<RunDetail run={makeRun()} />);
    expect(screen.getByText("Replied")).toBeInTheDocument();
    expect(screen.getByText("Baner 3BHK price?")).toBeInTheDocument();
    expect(screen.getByText("3 BHK starts at ₹1.2 Cr.")).toBeInTheDocument();
    const steps = within(screen.getByRole("list", { name: "Steps" })).getAllByRole("listitem");
    expect(steps.map((s) => s.querySelector("code")?.textContent)).toEqual(["guardrails", "router", "sales"]);
    expect(within(steps[2]).getByText("₹0.20")).toBeInTheDocument();
  });

  it("flags a blocked step and says no reply was sent", () => {
    render(
      <RunDetail
        run={makeRun({
          status: "blocked",
          output: null,
          steps: [
            {
              kind: "guardrail",
              name: "guardrails",
              detail: "Looks like a prompt-injection attempt",
              durationMs: 3,
              status: "blocked",
              costInr: null,
            },
          ],
        })}
      />,
    );
    expect(screen.getAllByText("Blocked")).toHaveLength(2); // the run and the step
    expect(screen.getByText("No reply")).toBeInTheDocument();
    expect(screen.getByLabelText("Guardrail")).toBeInTheDocument();
  });

  it("explains a skipped run and shows a failure's error", () => {
    const { unmount } = render(<RunDetail run={makeRun({ status: "skipped", output: null, steps: [] })} />);
    expect(screen.getByText("AI paused")).toBeInTheDocument();
    expect(screen.getByText("Nothing: a person has this chat")).toBeInTheDocument();
    unmount();

    render(<RunDetail run={makeRun({ status: "error", output: null, error: "Model timed out" })} />);
    expect(screen.getByText("Failed")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Model timed out");
  });
});
