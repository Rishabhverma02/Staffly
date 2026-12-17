"use client";

import styled from "styled-components";
import { Container } from "@/components/site";
import { alpha } from "@/styles";

export const Split = styled(Container)`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 80px;
  align-items: center;
  isolation: isolate; /* keeps the ask card's glow above the section background */

  ${({ theme }) => theme.tablet} {
    grid-template-columns: minmax(0, 1fr);
    gap: 56px;
  }
`;

export const CheckList = styled.ul`
  display: grid;
  gap: 20px;
  list-style: none;
  margin: 40px 0 0;
  padding: 0;

  li {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr);
    gap: 14px;
  }
  svg { width: 22px; height: 22px; margin-top: 2px; color: ${({ theme }) => theme.color.sky}; }
  strong { color: ${({ theme }) => theme.color.white}; font-weight: 500; }
`;

// The example "question for your team" card, with a soft glow behind it.
export const AskCard = styled.div`
  position: relative;
  padding: 28px;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.nightSoft};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.nightLine};

  &::before {
    content: "";
    position: absolute;
    inset: -1px;
    z-index: -1;
    border-radius: inherit;
    background: ${({ theme }) => theme.gradient};
    filter: blur(48px);
    opacity: 0.35;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 24px;
    font-size: 14px;
  }
  header strong { color: ${({ theme }) => theme.color.white}; font-weight: 500; }
`;

export const AskTitle = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 12px;
`;

// A message in the ask card; $ai is Staffly's reply.
export const Quote = styled.div<{ $ai?: boolean }>`
  padding: 16px;
  border-radius: 16px;
  margin-bottom: 12px;
  background: ${({ $ai, theme }) => ($ai ? alpha(theme.color.brand, 0.14) : alpha(theme.color.white, 0.05))};

  small {
    display: block;
    margin-bottom: 6px;
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 11px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${({ theme }) => alpha(theme.color.white, 0.5)};
  }
  p { margin: 0; color: ${({ theme }) => theme.color.white}; }
`;

// Buttons drawn for the illustration only (not clickable).
export const FakeButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 20px;

  span {
    padding: 8px 16px;
    border-radius: ${({ theme }) => theme.radius.pill};
    font-size: 14px;
    color: ${({ theme }) => theme.color.white};
    box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.nightLine};
  }
  span:first-child {
    background: ${({ theme }) => theme.color.white};
    color: ${({ theme }) => theme.color.ink};
    box-shadow: none;
  }
`;
