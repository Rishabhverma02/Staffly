"use client";

import { useState } from "react";

/**
 * Horizontal bars for a funnel: one series, so one colour; length carries magnitude.
 * Bars are ≤ 24px thick, square at the baseline and 4px-rounded at the data end,
 * with the value at the tip. Hover or focus shows the conversion from the previous stage.
 */
export function FunnelBars({ data }: { data: { stage: string; value: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value));

  return (
    <ul className="space-y-2.5">
      {data.map((d, i) => {
        const prev = i > 0 ? data[i - 1].value : null;
        const conv = prev ? Math.round((d.value / prev) * 100) : null;
        const pct = (d.value / max) * 100;
        return (
          <li
            key={d.stage}
            tabIndex={0}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            aria-label={`${d.stage}: ${d.value}${conv !== null ? `, ${conv}% of previous stage` : ""}`}
            className="relative grid grid-cols-[88px_1fr_36px] items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span className="truncate text-xs text-muted">{d.stage}</span>
            <div className="h-5">
              <div
                className="h-full rounded-r-[4px] bg-[var(--series-1)] transition-opacity"
                style={{ width: `${pct}%`, minWidth: 2, opacity: active === null || active === i ? 1 : 0.55 }}
              />
            </div>
            <span className="tabular text-right text-xs font-medium">{d.value}</span>
            {active === i && conv !== null && (
              <div className="pointer-events-none absolute top-0 right-0 z-10 -translate-y-full rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs shadow-sm">
                <span className="tabular font-medium">{conv}%</span>
                <span className="text-muted"> of {data[i - 1].stage.toLowerCase()}</span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
