"use client";

import { useState } from "react";
import { Bar, Count, Row, Rows, Stage, StepTip, Track } from "./FunnelBars.styled";
import { TipMuted, TipValue } from "./shared.styled";

/**
 * Horizontal bars for a funnel: one series, so one colour; length carries magnitude.
 * Hover or focus shows the conversion from the previous stage.
 */
export function FunnelBars({ data }: { data: { stage: string; value: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value));

  return (
    <Rows>
      {data.map((d, i) => {
        const prev = i > 0 ? data[i - 1].value : null;
        const conv = prev ? Math.round((d.value / prev) * 100) : null;
        return (
          <Row
            key={d.stage}
            tabIndex={0}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            aria-label={`${d.stage}: ${d.value}${conv !== null ? `, ${conv}% of previous stage` : ""}`}
          >
            <Stage>{d.stage}</Stage>
            <Track>
              <Bar $percent={max ? (d.value / max) * 100 : 0} $dimmed={active !== null && active !== i} />
            </Track>
            <Count className="tabular">{d.value}</Count>
            {active === i && conv !== null && (
              <StepTip>
                <TipValue className="tabular">{conv}%</TipValue>
                <TipMuted> of {data[i - 1].stage.toLowerCase()}</TipMuted>
              </StepTip>
            )}
          </Row>
        );
      })}
    </Rows>
  );
}
