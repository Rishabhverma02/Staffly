"use client";

import { useState } from "react";
import type { DailyCount } from "@/lib/types";
import { TipMuted, TipValue } from "../shared.styled";
import {
  Area,
  Crosshair,
  Dot,
  EndValue,
  GridLine,
  Line,
  Plot,
  PointTip,
  Svg,
  Table,
  TableToggle,
} from "./LineChart.styled";
import { chartGeometry, HEIGHT, nearestIndex, PAD, showsDayLabel } from "./lineChart.utils";
import { useElementWidth } from "./useElementWidth";

/**
 * One series as a line and area, with a crosshair tooltip and the latest value at the end.
 * One series, so no legend: the card title names what is plotted.
 */
export function LineChart({ data, unit, label }: { data: DailyCount[]; unit: string; label: string }) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const { ticks, innerW, innerH, x, y, line, area } = chartGeometry(data, width);
  const lastIndex = data.length - 1;
  const last = data[lastIndex];
  const active = hover !== null ? data[hover] : null;

  function onMove(e: React.PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    setHover(nearestIndex((e.clientX - rect.left) / rect.width, data.length));
  }

  return (
    <div>
      <Plot ref={ref}>
        {width > 0 && (
          <Svg width={width} height={HEIGHT} role="img" aria-label={label}>
            {ticks.map((t) => (
              <g key={t}>
                <GridLine x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
                <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="tabular">
                  {t}
                </text>
              </g>
            ))}
            {data.map((d, i) =>
              showsDayLabel(i, data.length) ? (
                <text key={d.day} x={x(i)} y={HEIGHT - 8} textAnchor="middle">
                  {d.day}
                </text>
              ) : null,
            )}
            <Area d={area} />
            <Line d={line} />

            <Dot cx={x(lastIndex)} cy={y(last.value)} r={4} />
            <EndValue x={x(lastIndex) + 8} y={y(last.value)} dy="0.32em" className="tabular">
              {last.value}
            </EndValue>

            {active && hover !== null && (
              <g pointerEvents="none">
                <Crosshair x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={y(0)} />
                <Dot cx={x(hover)} cy={y(active.value)} r={5} />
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
          </Svg>
        )}
        {active && hover !== null && (
          <PointTip $left={x(hover)} $top={y(active.value) - 10}>
            <p>
              <TipMuted>{active.day}</TipMuted>
            </p>
            <p>
              <TipValue className="tabular">
                {active.value} {unit}
              </TipValue>
            </p>
          </PointTip>
        )}
      </Plot>
      <TableToggle>
        <summary>View as table</summary>
        <Table className="tabular">
          <tbody>
            {data.map((d) => (
              <tr key={d.day}>
                <td>{d.day}</td>
                <td>{d.value}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </TableToggle>
    </div>
  );
}
