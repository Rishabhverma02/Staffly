"use client";

import styled, { css, keyframes } from "styled-components";
import { Container } from "@/components/site";
import { alpha } from "@/styles";
import { entrance } from "./shared.styled";

export const PreviewStage = styled(Container)`
  position: relative;
  z-index: 1;
  margin-top: 88px;
  ${entrance(380)}

  ${({ theme }) => theme.mobile} {
    margin-top: 56px;
  }
`;

export const PreviewFrame = styled.figure`
  margin: 0;
  padding: 12px;
  border-radius: ${({ theme }) => theme.radius.lg};
  background:
    radial-gradient(120% 80% at 0% 0%, ${({ theme }) => alpha(theme.color.brand, 0.18)}, transparent 60%),
    radial-gradient(120% 80% at 100% 100%, ${({ theme }) => alpha(theme.color.violet, 0.16)}, transparent 60%),
    ${({ theme }) => theme.color.surface};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.line};

  ${({ theme }) => theme.mobile} {
    padding: 8px;
    border-radius: ${({ theme }) => theme.radius.md};
  }
`;

export const Window = styled.div`
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.color.white};
  box-shadow: ${({ theme }) => theme.shadow.float};

  ${({ theme }) => theme.mobile} {
    border-radius: 14px;
  }
`;

export const WindowBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 16px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  font-size: 13px;
  color: ${({ theme }) => theme.color.faint};

  span { margin-left: 12px; }
`;

// One of the three coloured dots; $index picks its colour from theme.windowDots.
export const WindowDot = styled.i<{ $index: number }>`
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: ${({ $index, theme }) => theme.windowDots[$index].fill};
  border: 1px solid ${({ $index, theme }) => theme.windowDots[$index].edge};
`;

export const WindowBody = styled.div`
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr) 280px;
  height: 540px;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: 220px minmax(0, 1fr);
  }
  ${({ theme }) => theme.mobile} {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
  }
`;

export const Pane = styled.div<{ $hideBelow?: "tablet" | "mobile" }>`
  min-width: 0;
  border-right: 1px solid ${({ theme }) => theme.color.line};
  &:last-child { border-right: 0; }

  ${({ $hideBelow, theme }) =>
    $hideBelow &&
    css`
      ${theme[$hideBelow]} { display: none; }
    `}
`;

export const PaneTitle = styled.div`
  padding: 16px 18px 10px;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.faint};
`;

export const LeadRow = styled.div<{ $active?: boolean }>`
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 10px;
  align-items: center;
  margin: 2px 8px;
  padding: 10px;
  border-radius: 12px;
  background: ${({ $active, theme }) => ($active ? theme.color.surfaceStrong : "transparent")};

  > div { min-width: 0; }
  strong {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font-size: 14px;
    font-weight: 500;
    color: ${({ theme }) => theme.color.ink};
  }
  p {
    margin: 2px 0 0;
    font-size: 13px;
    color: ${({ theme }) => theme.color.muted};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

export const ChatPane = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: ${({ theme }) => theme.color.chat};
`;

export const ChatHead = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: ${({ theme }) => theme.color.whatsapp};
  color: ${({ theme }) => theme.color.white};

  strong { display: block; font-size: 14px; font-weight: 500; }
  small { font-size: 12px; opacity: 0.8; }
`;

export const ChatBody = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px;
  overflow: hidden;
`;

const bubbleIn = keyframes`
  from { opacity: 0; transform: translateY(8px) scale(0.98); }
  to { opacity: 1; transform: none; }
`;

// A chat message; $out is a reply from the business. $index staggers their entrance.
export const Bubble = styled.p<{ $out?: boolean; $index: number }>`
  position: relative;
  margin: 0;
  max-width: 82%;
  padding: 8px 12px 18px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.45;
  color: ${({ theme }) => theme.color.chatInk};
  align-self: ${({ $out }) => ($out ? "flex-end" : "flex-start")};
  background: ${({ $out, theme }) => ($out ? theme.color.chatOut : theme.color.white)};
  border-top-${({ $out }) => ($out ? "right" : "left")}-radius: 4px;
  box-shadow: 0 1px 1px ${({ theme }) => alpha(theme.color.ink, 0.06)};
  animation: ${bubbleIn} 0.5s ease both;
  animation-delay: ${({ $index }) => 700 + $index * 260}ms;

  time {
    position: absolute;
    right: 10px;
    bottom: 3px;
    font-size: 10px;
    color: ${({ theme }) => theme.color.chatMeta};
  }
`;

export const Facts = styled.dl`
  margin: 0;
  padding: 0 18px;

  div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
    font-size: 14px;
  }
  dt { color: ${({ theme }) => theme.color.muted}; }
  dd { margin: 0; color: ${({ theme }) => theme.color.ink}; font-weight: 500; text-align: right; }
`;

export const VisitCard = styled.div`
  margin: 18px;
  padding: 16px;
  border-radius: 16px;
  background: ${({ theme }) => theme.color.brandSoft};
  color: ${({ theme }) => theme.color.ink};

  small {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: ${({ theme }) => theme.color.brand};
    font-weight: 500;
  }
  strong { display: block; margin-top: 8px; font-size: 16px; font-weight: 500; }
  p { margin: 2px 0 0; font-size: 13px; color: ${({ theme }) => theme.color.muted}; }
  svg { width: 14px; height: 14px; }
`;

export const PreviewCaption = styled.figcaption`
  padding: 14px 8px 2px;
  text-align: center;
  font-size: 13px;
  color: ${({ theme }) => theme.color.faint};
`;
