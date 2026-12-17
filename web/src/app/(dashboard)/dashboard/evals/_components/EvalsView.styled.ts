"use client";

import styled from "styled-components";
import { Badge, Card, CardHeader, DataTable } from "@/components/ui";

export const Tiles = styled.section`
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: 12px;

  ${({ theme }) => theme.app.sm} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`;

export const RunsCard = styled(Card)`
  margin-top: 16px;
  overflow-x: auto;
`;

export const RunsHeader = styled(CardHeader)`
  padding-bottom: 12px;
`;

// Roomier than the default table, with a line above the headings and no tint on hover.
export const RunsTable = styled(DataTable)`
  thead tr {
    border-top: 1px solid ${({ theme }) => theme.app.color.border};
  }
  th,
  td {
    padding-left: 20px;
    padding-right: 20px;
  }
  td {
    padding-top: 12px;
    padding-bottom: 12px;
  }
  tbody tr:hover {
    background: transparent;
  }
`;

export const Version = styled.span`
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 13px;
`;

export const LiveBadge = styled(Badge)`
  margin-left: 8px;
`;

export const Rate = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;

  span {
    font-size: 12px;
    line-height: ${16 / 12};
    font-weight: 500;
  }
`;

export const Meter = styled.div`
  height: 6px;
  width: 112px;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.app.radius.pill};
  background: ${({ theme }) => theme.app.color.accentSoft};
`;

// The width comes from data, so it goes in a style attribute rather than a new class per value.
export const MeterFill = styled.div.attrs<{ $percent: number }>(({ $percent }) => ({
  style: { width: `${$percent}%` },
}))<{ $percent: number }>`
  height: 100%;
  border-radius: ${({ theme }) => theme.app.radius.pill};
  background: ${({ theme }) => theme.app.color.accent};
`;
