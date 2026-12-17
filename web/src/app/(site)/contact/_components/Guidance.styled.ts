"use client";

import styled from "styled-components";
import { alpha } from "@/styles";

export const Side = styled.div`
  display: grid;
  gap: 16px;
  align-content: start;
`;

// A contact detail with its icon: email, location, operator.
export const InfoCard = styled.div`
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 16px;
  align-items: center;
  padding: 24px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.surface};

  > span {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: ${({ theme }) => theme.color.white};
    color: ${({ theme }) => theme.color.ink};
    box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};
  }
  svg { width: 20px; height: 20px; }
  h3 {
    margin: 0 0 2px;
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: ${({ theme }) => theme.color.faint};
  }
  p { margin: 0; color: ${({ theme }) => theme.color.ink}; overflow-wrap: anywhere; }
`;

// The dark "Helpful to include" card, with a numbered list.
export const GuideCard = styled.div`
  padding: 28px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.night};
  color: ${({ theme }) => alpha(theme.color.white, 0.72)};

  h3 { margin: 0 0 16px; font-size: 20px; color: ${({ theme }) => theme.color.white}; }
  ol { margin: 0; padding: 0; list-style: none; display: grid; gap: 14px; counter-reset: guide; }
  li {
    counter-increment: guide;
    display: grid;
    grid-template-columns: 28px minmax(0, 1fr);
    gap: 12px;
    font-size: 15px;
  }
  li::before {
    content: counter(guide, decimal-leading-zero);
    font-family: ${({ theme }) => theme.font.mono};
    font-size: 12px;
    padding-top: 3px;
    color: ${({ theme }) => alpha(theme.color.white, 0.45)};
  }
  p { margin: 20px 0 0; font-size: 14px; }
  a { color: ${({ theme }) => theme.color.linkOnNight}; }
  a:hover { color: ${({ theme }) => theme.color.linkOnNightHover}; }
`;
