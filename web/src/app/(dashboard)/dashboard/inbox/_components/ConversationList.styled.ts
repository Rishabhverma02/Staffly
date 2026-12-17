"use client";

import Link from "next/link";
import styled from "styled-components";
import { ListToolbar } from "@/components/conversation";
import { Badge } from "@/components/ui";

export const FilterNav = styled(ListToolbar).attrs({ as: "nav" })`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
`;

export const FilterLink = styled(Link)`
  white-space: nowrap;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
  text-decoration: none;

  &:hover {
    color: ${({ theme }) => theme.app.color.fg};
  }
  &[aria-current] {
    background: ${({ theme }) => theme.app.color.subtle};
    font-weight: 500;
    color: inherit;
  }
`;

export const StatusBadge = styled(Badge)`
  margin-top: 6px;
`;

export const EmptyList = styled.li`
  padding: 24px;
  text-align: center;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;
