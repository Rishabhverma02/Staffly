"use client";

import styled from "styled-components";
import { alpha } from "@/styles";

// Text styles shared by the website sections.

// The small mono label above a section title.
export const Eyebrow = styled.p<{ $onDark?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 20px;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${({ $onDark, theme }) => ($onDark ? alpha(theme.color.white, 0.6) : theme.color.muted)};

  &::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${({ theme }) => theme.gradient};
  }
`;

export const SectionTitle = styled.h2`
  font-size: clamp(34px, 4.6vw, 56px);
  margin: 0 0 20px;
  max-width: 820px;
`;

export const Lead = styled.p`
  font-size: clamp(17px, 1.6vw, 20px);
  line-height: 1.55;
  color: inherit;
  opacity: 0.9;
  margin: 0;
  max-width: 640px;
`;

export const GradientText = styled.span`
  background: ${({ theme }) => theme.gradient};
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
`;
