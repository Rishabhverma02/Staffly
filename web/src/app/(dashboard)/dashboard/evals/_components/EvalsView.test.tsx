import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { EvalRun } from "@/lib/types";
import { EvalsView } from "./EvalsView";

const run = (overrides: Partial<EvalRun>): EvalRun =>
  ({
    id: "r1",
    promptVersion: "v4",
    passed: 47,
    cases: 50,
    avgCostInr: 0.9,
    p50LatencyMs: 1100,
    note: "Shorter greeting",
    date: "8 Dec",
    ...overrides,
  }) as EvalRun;

describe("EvalsView", () => {
  const runs = [run({}), run({ id: "r2", promptVersion: "v3", passed: 44, avgCostInr: 1.2, p50LatencyMs: 1000 })];

  it("compares the latest run with the one before", () => {
    render(<EvalsView runs={runs} />);
    const latest = screen.getByRole("region", { name: "Latest run" });
    expect(within(latest).getByText("Pass rate · v4")).toBeInTheDocument();
    expect(within(latest).getByText("94%")).toBeInTheDocument();
    expect(within(latest).getByText("+6.0 pts")).toBeInTheDocument();
    expect(within(latest).getByText("-25%")).toBeInTheDocument(); // cheaper
    expect(within(latest).getByText("10%")).toBeInTheDocument(); // slower
  });

  it("lists every run, marking the live one, with a pass-rate meter", () => {
    render(<EvalsView runs={runs} />);
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByText("Live")).toBeInTheDocument();
    expect(screen.getByRole("meter", { name: "Pass rate 88%" })).toHaveAttribute("aria-valuenow", "88");
    expect(screen.getByText("44/50")).toBeInTheDocument();
  });
});
