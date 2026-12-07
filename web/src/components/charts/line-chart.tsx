"use client";

import { useCallback, useRef, useState } from "react";
import type { DailyCount } from "@/lib/types";

const HEIGHT = 220;
const PAD = { top: 16, right: 40, bottom: 28, left: 36 };

/** Top of the y-axis: a round number at or above `max`, never 0 (an all-zero series still draws). */
export function niceMax(max: number) {
  if (max <= 0) return 2;
  const step = max <= 10 ? 2 : max <= 50 ? 10 : max <= 100 ? 20 : 50;
  return Math.ceil(max / step) * step;
}

/**
 * Single-series line + area chart with a crosshair tooltip and an end-value label.
 * One series → no legend box; the card title names what is plotted.
 */
export function LineChart({ data, unit, label }: { data: DailyCount[]; unit: string; label: string }) {
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const observer = useRef<ResizeObserver | null>(null);

  // Callback ref: measure the container and keep measuring on resize.
  const measure = useCallback((node: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!node) return;
    observer.current = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.current.observe(node);
  }, []);

  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const ticks = [0, max / 2, max];
  const innerW = Math.max(width - PAD.left - PAD.right, 0);
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (data.length === 1 ? 0 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;

  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(d.value)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const last = data[data.length - 1];

  function onMove(e: React.PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - rect.left) / rect.width;
    setHover(Math.min(data.length - 1, Math.max(0, Math.round(rel * (data.length - 1)))));
  }

  const active = hover !== null ? data[hover] : null;

  return (
    <div>
      <div ref={measure} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" aria-label={label} className="block overflow-visible">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" strokeWidth={1} />
                <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="tabular fill-muted text-[11px]">
                  {t}
                </text>
              </g>
            ))}
            {data.map((d, i) =>
              i % 3 === 0 || i === data.length - 1 ? (
                <text key={d.day} x={x(i)} y={HEIGHT - 8} textAnchor="middle" className="fill-muted text-[11px]">
                  {d.day}
                </text>
              ) : null,
            )}
            <path d={area} fill="var(--series-1)" opacity={0.1} />
            <path d={line} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

            {/* end label: the latest value */}
            <circle cx={x(data.length - 1)} cy={y(last.value)} r={4} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
            <text x={x(data.length - 1) + 8} y={y(last.value)} dy="0.32em" className="tabular fill-fg text-[11px] font-medium">
              {last.value}
            </text>

            {active && hover !== null && (
              <g pointerEvents="none">
                <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={y(0)} stroke="var(--chart-axis)" strokeWidth={1} />
                <circle cx={x(hover)} cy={y(active.value)} r={5} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
              </g>
            )}
            <rect
              x={PAD.left}
              y={PAD.top}
              width={innerW}
              height={innerH}
              fill="transparent"
              onPointerMove={onMove}
              onPointerLeave={() => setHover(null)}
            />
          </svg>
        )}
        {active && hover !== null && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs shadow-sm"
            style={{ left: x(hover), top: y(active.value) - 10 }}
          >
            <p className="text-muted">{active.day}</p>
            <p className="tabular font-medium">
              {active.value} {unit}
            </p>
          </div>
        )}
      </div>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-muted hover:text-fg">View as table</summary>
        <table className="tabular mt-2 w-full max-w-xs">
          <tbody>
            {data.map((d) => (
              <tr key={d.day} className="border-b border-border last:border-0">
                <td className="py-1 text-muted">{d.day}</td>
                <td className="py-1 text-right">{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
