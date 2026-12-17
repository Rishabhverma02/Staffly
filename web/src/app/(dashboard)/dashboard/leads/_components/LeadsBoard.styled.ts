"use client";

import styled from "styled-components";
import { Card } from "@/components/ui";
import { alpha } from "@/styles";

const truncate = `
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Board = styled.div`
  display: grid;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 8px;

  ${({ theme }) => theme.app.md} {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
`;

export const StageColumn = styled.section`
  min-width: 208px;
  border-radius: ${({ theme }) => theme.app.radius.lg};
  background: ${({ theme }) => alpha(theme.app.color.subtle, 0.6)};
  padding: 8px;
`;

export const StageHeading = styled.h2`
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 6px 8px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;

  span {
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const CardList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const LeadCard = styled(Card)`
  padding: 12px;
`;

export const LeadName = styled.p`
  margin: 0;
  ${truncate}
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
`;

export const LeadSummary = styled.p`
  margin: 4px 0 0;
  ${truncate}
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const LeadFooter = styled.div`
  margin-top: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

export const LeadTime = styled.span`
  ${truncate}
  font-size: 11px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const EmptyStage = styled.li`
  padding: 16px 6px;
  text-align: center;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;
