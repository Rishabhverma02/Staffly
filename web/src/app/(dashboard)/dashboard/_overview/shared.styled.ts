"use client";

import Link from "next/link";
import styled from "styled-components";
import { Skeleton } from "@/components/ui";
import type { AppColor } from "@/styles";

// Layout and list pieces used by more than one part of the overview.

const columns = (n: number) => `repeat(${n}, minmax(0, 1fr))`;

/** The four key numbers: two across on phones, four on large screens. */
export const KeyNumbersGrid = styled.section`
  display: grid;
  grid-template-columns: ${columns(2)};
  gap: 12px;

  ${({ theme }) => theme.app.lg} {
    grid-template-columns: ${columns(4)};
  }
`;

/** The charts row: on large screens the first child takes two of three columns. */
export const ChartsRow = styled.section`
  margin-top: 16px;
  display: grid;
  gap: 16px;

  ${({ theme }) => theme.app.lg} {
    grid-template-columns: ${columns(3)};
    & > :first-child {
      grid-column: span 2 / span 2;
    }
  }
`;

export const TwoColumns = styled.section`
  margin-top: 16px;
  display: grid;
  gap: 16px;

  ${({ theme }) => theme.app.lg} {
    grid-template-columns: ${columns(2)};
  }
`;

/** "All approvals →": a small link in a card header. */
export const CardLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.accent};
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
  svg {
    width: 12px;
    height: 12px;
  }
`;

export const ItemList = styled.ul`
  margin: 0;
  padding: 8px 20px;
  list-style: none;

  & > li + li {
    border-top: 1px solid ${({ theme }) => theme.app.color.border};
  }
`;

export const Item = styled.li`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 0;
`;

export const ItemIcon = styled.span<{ $tone?: AppColor }>`
  display: flex;
  flex-shrink: 0;
  margin-top: 2px;
  color: ${({ $tone = "muted", theme }) => theme.app.color[$tone]};

  svg {
    width: 16px;
    height: 16px;
  }
`;

export const ItemBody = styled.div`
  min-width: 0;
  flex: 1;
`;

export const ItemText = styled.p`
  margin: 0;
  font-size: 14px;
  line-height: 20px;
`;

export const Muted = styled.span`
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const ItemsSkeleton = styled(Skeleton)`
  margin: 12px 20px;
  height: 80px;
`;
