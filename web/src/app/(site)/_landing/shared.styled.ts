"use client";

import styled, { css, keyframes } from "styled-components";
import { alpha, type StatusTone } from "@/styles";

// Styles used by more than one home page section.

const rise = keyframes`
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: none; }
`;

// The hero's staggered entrance: entrance(0), entrance(80)… (milliseconds of delay).
export const entrance = (delay: number) => css`
  animation: ${rise} 0.8s cubic-bezier(0.2, 0.7, 0.2, 1) both;
  animation-delay: ${delay}ms;
`;

// A round avatar with initials. $index picks a colour from theme.avatar.
export const Avatar = styled.span<{ $index?: number; $onDark?: boolean }>`
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: ${({ $index = 0, $onDark, theme }) =>
    $onDark ? alpha(theme.color.white, 0.2) : theme.avatar[$index % theme.avatar.length]};
  color: ${({ theme }) => theme.color.white};
  font-size: 13px;
  font-weight: 600;
`;

// A small status label: always text plus colour.
export const Pill = styled.span<{ $tone: StatusTone }>`
  display: inline-block;
  padding: 2px 8px;
  border-radius: ${({ theme }) => theme.radius.pill};
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  background: ${({ $tone, theme }) => theme.status[$tone].bg};
  color: ${({ $tone, theme }) => theme.status[$tone].fg};
`;

// A rounded square holding an icon.
export const IconBadge = styled.span<{ $onDark?: boolean }>`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: ${({ $onDark, theme }) => ($onDark ? alpha(theme.color.white, 0.08) : theme.color.surfaceStrong)};
  color: ${({ $onDark, theme }) => ($onDark ? theme.color.white : theme.color.ink)};

  svg { width: 20px; height: 20px; }
`;
