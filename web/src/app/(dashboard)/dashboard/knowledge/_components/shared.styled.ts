"use client";

import styled from "styled-components";
import { Card, Skeleton } from "@/components/ui";

// The page: two forms side by side on wide screens, then the documents and the question box.
export const FormColumns = styled.div`
  display: grid;
  gap: 16px;

  ${({ theme }) => theme.app.lg} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const Section = styled.div`
  margin-top: 16px;
`;

export const SectionCard = styled(Card)`
  margin-top: 16px;
`;

// On a phone the table scrolls inside the card. position: relative keeps the hidden "Actions" header
// (absolutely positioned) inside that scroll too; without it the whole page scrolled sideways.
export const TableCard = styled(Card)`
  position: relative;
  overflow-x: auto;
`;

export const DocumentsSkeleton = styled(Skeleton)`
  height: 160px;
`;

// Shared by the forms.
export const FormStack = styled.form`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const SubmitRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

export const Outcome = styled.p<{ $failed?: boolean }>`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ $failed, theme }) => ($failed ? theme.app.color.criticalText : theme.app.color.muted)};
`;
