"use client";

import styled from "styled-components";
import { Card, Skeleton } from "@/components/ui";

export const EmptyCard = styled(Card)`
  padding: 40px;
  text-align: center;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

// Shown while the leads load: the toolbar, then five board columns.
export const ToolbarBlock = styled(Skeleton)`
  margin-bottom: 16px;
  height: 32px;
  width: 320px;
`;

export const ColumnBlocks = styled.div`
  display: grid;
  gap: 12px;

  ${({ theme }) => theme.app.md} {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
`;

export const ColumnBlock = styled(Skeleton)`
  height: 256px;
`;
