"use client";

import styled from "styled-components";
import { Tooltip } from "../shared.styled";
import { HEIGHT } from "./lineChart.utils";

export const Plot = styled.div`
  position: relative;
  height: ${HEIGHT}px;
`;

export const Svg = styled.svg`
  display: block;
  overflow: visible;

  text {
    font-size: 11px;
    fill: ${({ theme }) => theme.app.color.muted};
  }
`;

export const GridLine = styled.line`
  stroke: ${({ theme }) => theme.app.color.chartGrid};
  stroke-width: 1;
`;

export const Area = styled.path`
  fill: ${({ theme }) => theme.app.color.series1};
  opacity: 0.1;
`;

export const Line = styled.path`
  fill: none;
  stroke: ${({ theme }) => theme.app.color.series1};
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
`;

export const Dot = styled.circle`
  fill: ${({ theme }) => theme.app.color.series1};
  stroke: ${({ theme }) => theme.app.color.surface};
  stroke-width: 2;
`;

export const EndValue = styled.text`
  && {
    fill: ${({ theme }) => theme.app.color.fg};
  }
  font-weight: 500;
`;

export const Crosshair = styled.line`
  stroke: ${({ theme }) => theme.app.color.chartAxis};
  stroke-width: 1;
`;

// Follows the pointer, so its position goes in `style` rather than a new class on every move.
export const PointTip = styled(Tooltip).attrs<{ $left: number; $top: number }>(({ $left, $top }) => ({
  style: { left: $left, top: $top },
}))`
  transform: translate(-50%, -100%);
`;

export const TableToggle = styled.details`
  margin-top: 8px;
  font-size: 12px;
  line-height: 16px;

  summary {
    cursor: pointer;
    color: ${({ theme }) => theme.app.color.muted};
  }
  summary:hover {
    color: ${({ theme }) => theme.app.color.fg};
  }
`;

export const Table = styled.table`
  margin-top: 8px;
  width: 100%;
  max-width: 320px;

  tr {
    border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  }
  tr:last-child {
    border-bottom: 0;
  }
  td {
    padding: 4px 0;
  }
  td:first-child {
    color: ${({ theme }) => theme.app.color.muted};
  }
  td:last-child {
    text-align: right;
  }
`;
