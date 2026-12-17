"use client";

import styled from "styled-components";
import { CardBody, Skeleton } from "@/components/ui";

export const Layout = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
`;

export const ReviewNote = styled.p.attrs({ role: "status" })`
  margin: 0;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: ${({ theme }) => theme.app.color.warningSoft};
  padding: 8px 12px;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.warningText};
`;

export const EmptyBody = styled(CardBody)`
  text-align: center;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const ProjectList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 16px;

  ${({ theme }) => theme.app.lg} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const ProjectsSkeleton = styled(Skeleton)`
  height: 160px;
`;
