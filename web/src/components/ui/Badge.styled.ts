"use client";

import styled from "styled-components";
import type { AppColor } from "@/styles";

export type Tone = "neutral" | "accent" | "good" | "warning" | "critical";

// Background and text colour for each tone.
const tones: Record<Tone, { bg: AppColor; fg: AppColor }> = {
  neutral: { bg: "subtle", fg: "muted" },
  accent: { bg: "accentSoft", fg: "accent" },
  good: { bg: "goodSoft", fg: "goodText" },
  warning: { bg: "warningSoft", fg: "warningText" },
  critical: { bg: "criticalSoft", fg: "criticalText" },
};

export const BadgeBox = styled.span<{ $tone: Tone }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  border-radius: ${({ theme }) => theme.app.radius.sm};
  padding: 2px 6px;
  font-size: 11px;
  font-weight: 500;
  background: ${({ $tone, theme }) => theme.app.color[tones[$tone].bg]};
  color: ${({ $tone, theme }) => theme.app.color[tones[$tone].fg]};

  & > svg {
    width: 12px;
    height: 12px;
    flex-shrink: 0;
  }
`;
