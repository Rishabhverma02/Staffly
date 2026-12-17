import { describe, expect, it } from "vitest";
import { stepBars, stepMeta, stepOffsets } from "./traces.utils";

describe("trace timeline", () => {
  it("starts each step where the one before ended", () => {
    expect(stepOffsets([{ durationMs: 4 }, { durationMs: 10 }, { durationMs: 26 }])).toEqual([0, 4, 14]);
    expect(stepOffsets([])).toEqual([]);
  });

  it("places each step's bar on the run's timeline", () => {
    const bars = stepBars({ totalMs: 40, steps: [{ durationMs: 10 }, { durationMs: 30 }] as never });
    expect(bars).toEqual([
      { left: 0, width: 25 },
      { left: 25, width: 75 },
    ]);
  });

  it("keeps a very short step visible", () => {
    const [, tiny] = stepBars({ totalMs: 1000, steps: [{ durationMs: 999 }, { durationMs: 1 }] as never });
    expect(tiny.width).toBe(0.8);
  });

  it("stretches the timeline when steps outlast the run's total", () => {
    const bars = stepBars({ totalMs: 10, steps: [{ durationMs: 20 }] as never });
    expect(bars[0].width).toBe(100);
  });
});

describe("stepMeta", () => {
  it("names steps by kind, and blocked steps as guardrails", () => {
    expect(stepMeta({ kind: "retrieval", name: "kb", status: "ok" }).label).toBe("Retrieval");
    expect(stepMeta({ kind: "agent", name: "sales", status: "blocked" }).label).toBe("Guardrail");
    expect(stepMeta({ kind: "agent", name: "pipeline", status: "ok" }).label).toBe("Pipeline");
  });
});
