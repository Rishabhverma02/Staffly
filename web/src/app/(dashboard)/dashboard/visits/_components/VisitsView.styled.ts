"use client";

import styled from "styled-components";
import { Card, Skeleton } from "@/components/ui";

export const EmptyCard = styled(Card)`
  padding: 32px;
  text-align: center;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Days = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const DayHeading = styled.h2`
  margin: 0 0 8px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const VisitList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;

  & > li + li {
    border-top: 1px solid ${({ theme }) => theme.app.color.border};
  }
`;

export const VisitsSkeleton = styled(Skeleton)`
  height: 160px;
`;
