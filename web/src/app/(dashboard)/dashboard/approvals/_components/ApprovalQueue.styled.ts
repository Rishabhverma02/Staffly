"use client";

import styled from "styled-components";
import { Card, Skeleton } from "@/components/ui";

export const Sections = styled.div`
  display: flex;
  flex-direction: column;
  gap: 32px;
`;

export const SectionHeading = styled.h2`
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;

  span {
    font-weight: 400;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const EmptyCard = styled(Card)`
  padding: 32px;
  text-align: center;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const PendingList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const DecidedList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;

  & > li + li {
    border-top: 1px solid ${({ theme }) => theme.app.color.border};
  }
`;

export const ApprovalsSkeleton = styled(Skeleton)`
  height: 256px;
`;
