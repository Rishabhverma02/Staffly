"use client";

import styled from "styled-components";
import { alpha } from "@/styles";

// A table of records: muted column headings, a line between rows, a tint on the row under the pointer.
// Line heights are ratios, as Tailwind's text sizes were, so smaller text inside a cell keeps its size.
export const DataTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  line-height: ${20 / 14};

  thead tr {
    text-align: left;
    font-size: 12px;
    line-height: ${16 / 12};
    color: ${({ theme }) => theme.app.color.muted};
  }
  tr {
    border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  }
  tbody tr:last-child {
    border-bottom: 0;
  }
  tbody tr:hover {
    background: ${({ theme }) => alpha(theme.app.color.subtle, 0.6)};
  }
  th {
    padding: 10px 16px;
    font-weight: 500;
  }
  td {
    padding: 10px 16px;
  }
`;

export const Th = styled.th<{ $align?: "right" }>`
  ${({ $align }) => $align && `text-align: ${$align};`}
`;

export const Td = styled.td<{ $align?: "right"; $muted?: boolean }>`
  ${({ $align }) => $align && `text-align: ${$align};`}
  ${({ $muted, theme }) => $muted && `color: ${theme.app.color.muted};`}
`;
