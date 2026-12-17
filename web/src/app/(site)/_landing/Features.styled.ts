"use client";

import styled from "styled-components";
import { Avatar } from "./shared.styled";

export const Bento = styled.div`
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(3, minmax(0, 1fr));

  ${({ theme }) => theme.tablet} {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  ${({ theme }) => theme.mobile} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

// A feature card; $span is how many of the three columns it covers.
export const BentoCard = styled.article<{ $span?: number }>`
  display: flex;
  flex-direction: column;
  gap: 32px;
  grid-column: span ${({ $span }) => $span ?? 1};
  min-height: 300px;
  padding: 32px;
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.color.surface};
  transition: background 0.3s ease;

  &:hover { background: ${({ theme }) => theme.color.surfaceStrong}; }
  h3 { margin: 0 0 8px; font-size: 22px; }
  p { margin: 0; color: ${({ theme }) => theme.color.muted}; max-width: 440px; }

  ${({ theme }) => theme.tablet} {
    grid-column: span ${({ $span }) => Math.min($span ?? 1, 2)};
  }
  ${({ theme }) => theme.mobile} {
    grid-column: span 1;
    min-height: 0;
    padding: 24px;
  }
`;

export const CardText = styled.div`
  margin-top: auto;
`;

// The small illustration at the top of a card.
export const Visual = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
`;

export const Chip = styled.span<{ $strong?: boolean }>`
  padding: 8px 14px;
  border-radius: ${({ theme }) => theme.radius.pill};
  font-size: 15px;
  background: ${({ $strong, theme }) => ($strong ? theme.color.ink : theme.color.white)};
  color: ${({ $strong, theme }) => ($strong ? theme.color.white : theme.color.ink)};
  box-shadow: ${({ $strong, theme }) => ($strong ? "none" : `inset 0 0 0 1px ${theme.color.line}`)};
`;

export const Timeline = styled.ol`
  display: grid;
  gap: 10px;
  width: 100%;
  max-width: 440px;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border-radius: 14px;
    background: ${({ theme }) => theme.color.white};
    box-shadow: ${({ theme }) => theme.shadow.card};
    font-size: 14px;
    color: ${({ theme }) => theme.color.ink};
  }
  li span { display: inline-flex; align-items: center; gap: 10px; }
  time { font-family: ${({ theme }) => theme.font.mono}; font-size: 12px; color: ${({ theme }) => theme.color.faint}; }
  svg { width: 16px; height: 16px; color: ${({ theme }) => theme.color.brand}; }
`;

export const MiniInbox = styled.ul`
  display: grid;
  gap: 8px;
  width: 100%;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    gap: 12px;
    align-items: center;
    padding: 10px 14px;
    border-radius: 14px;
    background: ${({ theme }) => theme.color.white};
    box-shadow: ${({ theme }) => theme.shadow.card};
    font-size: 14px;
    color: ${({ theme }) => theme.color.ink};
  }
  li > span:nth-child(2) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  ${Avatar} { width: 30px; height: 30px; font-size: 12px; }
`;
