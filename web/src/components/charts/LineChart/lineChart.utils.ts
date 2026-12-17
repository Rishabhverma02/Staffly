import type { DailyCount } from "@/lib/types";

export const HEIGHT = 220;
export const PAD = { top: 16, right: 40, bottom: 28, left: 36 };

/** Top of the y-axis: a round number at or above `max`, never 0 (an all-zero series still draws). */
export function niceMax(max: number) {
  if (max <= 0) return 2;
  const step = max <= 10 ? 2 : max <= 50 ? 10 : max <= 100 ? 20 : 50;
  return Math.ceil(max / step) * step;
}

/** Where everything goes in a chart `width` pixels wide: scales, axis ticks and the SVG paths. */
export function chartGeometry(data: DailyCount[], width: number) {
  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const innerW = Math.max(width - PAD.left - PAD.right, 0);
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (data.length === 1 ? 0 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;

  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(d.value)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;

  return { ticks: [0, max / 2, max], innerW, innerH, x, y, line, area };
}

/** The data point nearest to a pointer that is `fraction` (0–1) of the way across the plot. */
export function nearestIndex(fraction: number, count: number) {
  return Math.min(count - 1, Math.max(0, Math.round(fraction * (count - 1))));
}

/** Which days get an x-axis label: every third, and always the last. */
export const showsDayLabel = (i: number, count: number) => i % 3 === 0 || i === count - 1;
