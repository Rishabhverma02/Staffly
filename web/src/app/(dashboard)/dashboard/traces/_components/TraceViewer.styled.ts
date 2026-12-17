"use client";

import Link from "next/link";
import styled from "styled-components";
import { Card, RowPreview, Skeleton } from "@/components/ui";

export const Layout = styled.div`
  display: grid;
  gap: 16px;

  ${({ theme }) => theme.app.lg} {
    grid-template-columns: 280px 1fr;
  }
`;

/** "No runs yet" and "Select a run". */
export const NoticeCard = styled(Card)`
  padding: 40px;
  text-align: center;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const InlineLink = styled(Link)`
  color: ${({ theme }) => theme.app.color.accent};
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

/* The list of runs */

export const ListCard = styled(Card)`
  height: fit-content;
  overflow: hidden;
`;

export const Runs = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;

  & > li + li {
    border-top: 1px solid ${({ theme }) => theme.app.color.border};
  }
`;

export const RunInput = styled(RowPreview)`
  margin-top: 2px;
`;

export const RunMeta = styled.p`
  margin: 2px 0 0;
  font-size: 11px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const TracesSkeleton = styled(Skeleton)`
  height: 384px;
`;
