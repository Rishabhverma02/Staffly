import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LineChart } from "./LineChart";
import { chartGeometry, HEIGHT, nearestIndex, niceMax, PAD, showsDayLabel } from "./lineChart.utils";

const days = [
  { day: "1 Dec", value: 2 },
  { day: "2 Dec", value: 5 },
  { day: "3 Dec", value: 3 },
];

describe("line chart scale", () => {
  it("never has a zero top, so an empty chart still draws", () => {
    expect(niceMax(0)).toBe(2);
    expect(niceMax(7)).toBe(8);
    expect(niceMax(41)).toBe(50);
    expect(niceMax(95)).toBe(100);
    expect(niceMax(120)).toBe(150);
  });

  it("spans the plot from the first day to the last, and zero to the top", () => {
    const { x, y, ticks, innerW } = chartGeometry(days, 400);
    expect(innerW).toBe(400 - PAD.left - PAD.right);
    expect(x(0)).toBe(PAD.left);
    expect(x(2)).toBe(400 - PAD.right);
    expect(ticks).toEqual([0, 3, 6]);
    expect(y(0)).toBe(HEIGHT - PAD.bottom);
    expect(y(6)).toBe(PAD.top);
  });

  it("draws a single day at the left edge", () => {
    const { x, line } = chartGeometry([{ day: "1 Dec", value: 1 }], 400);
    expect(x(0)).toBe(PAD.left);
    expect(line.startsWith("M")).toBe(true);
  });

  it("picks the nearest day under the pointer", () => {
    expect(nearestIndex(0, 14)).toBe(0);
    expect(nearestIndex(0.5, 3)).toBe(1);
    expect(nearestIndex(1.2, 3)).toBe(2);
    expect(nearestIndex(-0.1, 3)).toBe(0);
  });

  it("labels every third day and the last", () => {
    expect([...Array(14).keys()].filter((i) => showsDayLabel(i, 14))).toEqual([0, 3, 6, 9, 12, 13]);
  });
});

describe("LineChart", () => {
  // jsdom has no ResizeObserver sizes, so the plot itself never draws; the table always does.
  it("offers the numbers as a table", () => {
    render(<LineChart data={days} unit="leads" label="Leads per day" />);
    fireEvent.click(screen.getByText("View as table"));
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent("2 Dec5");
  });
});
