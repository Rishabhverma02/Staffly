"use client";

import styled, { css } from "styled-components";
import { Card, Skeleton } from "@/components/ui";

// The page: cards two to a row on wide screens; the forms take the whole row.
export const SettingsGrid = styled.div`
  display: grid;
  gap: 16px;

  ${({ theme }) => theme.app.lg} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

export const WideCard = styled(Card)`
  ${({ theme }) => theme.app.lg} {
    grid-column: span 2 / span 2;
  }
`;

export const PanelSkeleton = styled(Skeleton)<{ $height: number }>`
  height: ${({ $height }) => $height}px;
`;

// A list of rows with a line between them, under a card's header. Render it as="ul" for a list.
export const InfoList = styled.div`
  margin: 0;
  padding: 8px 20px;
  list-style: none;

  & > * + * {
    border-top: 1px solid ${({ theme }) => theme.app.color.border};
  }
`;

// Shared by the forms.
export const Stack = styled.div<{ $gap?: number }>`
  display: flex;
  flex-direction: column;
  gap: ${({ $gap = 16 }) => $gap}px;
`;

export const FormStack = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const SaveRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

export const Small = styled.p<{ $tone?: "muted" | "critical" }>`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ $tone = "muted", theme }) =>
    $tone === "critical" ? theme.app.color.criticalText : theme.app.color.muted};
`;

// A tinted note: a warning, a success or a failure.
type NoteTone = "warning" | "good" | "critical";
const noteColors = {
  warning: { bg: "warningSoft", fg: "warningText" },
  good: { bg: "goodSoft", fg: "goodText" },
  critical: { bg: "criticalSoft", fg: "criticalText" },
} as const;

export const noteStyles = css<{ $tone: NoteTone }>`
  margin: 0;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: ${({ $tone, theme }) => theme.app.color[noteColors[$tone].bg]};
  padding: 8px 12px;
  font-size: 14px;
  line-height: 20px;
  color: ${({ $tone, theme }) => theme.app.color[noteColors[$tone].fg]};
`;

export const Note = styled.p<{ $tone: NoteTone }>`
  ${noteStyles}
`;
