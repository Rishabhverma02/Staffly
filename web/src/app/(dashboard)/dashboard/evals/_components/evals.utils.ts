import type { Delta } from "@/components/charts";

/** Share of cases that passed, as a percentage with one decimal. */
export function passRate(passed: number, cases: number): number {
  return Math.round((passed / cases) * 1000) / 10;
}

/** Whole-number percentage change from `before` to `now`. */
export function percentChange(now: number, before: number): number {
  return Math.round(((now - before) / before) * 100);
}

/** A delta for something where lower is better (cost, latency). */
export function lowerIsBetter(change: number, versus: string): Delta {
  return { text: `${change}%`, direction: change <= 0 ? "down" : "up", good: change <= 0, label: `vs ${versus}` };
}
