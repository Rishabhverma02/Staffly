"use client";

import Link from "next/link";
import styled, { css } from "styled-components";
import type { Message } from "@/lib/types";

export const SystemNote = styled.li`
  text-align: center;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};

  span {
    border-radius: ${({ theme }) => theme.app.radius.pill};
    border: 1px solid ${({ theme }) => theme.app.color.border};
    background: ${({ theme }) => theme.app.color.surface};
    padding: 4px 12px;
  }
`;

/** One message. `data-side` says which side of the thread it sits on. */
export const Bubble = styled.li`
  display: flex;
  flex-direction: column;
  align-items: flex-start;

  &[data-side="right"] {
    align-items: flex-end;
  }
`;

const roleColors = {
  customer: css`
    border: 1px solid ${({ theme }) => theme.app.color.border};
    background: ${({ theme }) => theme.app.color.surface};
  `,
  agent: css`
    background: ${({ theme }) => theme.app.color.accent};
    color: ${({ theme }) => theme.app.color.accentFg};
  `,
  human: css`
    background: ${({ theme }) => theme.app.color.fg};
    color: ${({ theme }) => theme.app.color.bg};
  `,
};

// The corner nearest the edge is tucked in, like a speech bubble.
export const BubbleText = styled.div<{ $role: Exclude<Message["role"], "system">; $onRight: boolean }>`
  max-width: 85%;
  white-space: pre-wrap;
  border-radius: 16px;
  ${({ $onRight }) => ($onRight ? "border-top-right-radius: 4px;" : "border-top-left-radius: 4px;")}
  padding: 8px 14px;
  font-size: 14px;
  line-height: 1.625;
  ${({ $role }) => roleColors[$role]}
`;

export const Sources = styled.div<{ $onRight: boolean }>`
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-width: 85%;
  justify-content: ${({ $onRight }) => ($onRight ? "flex-end" : "flex-start")};
`;

export const Source = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border-radius: 6px;
  border: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.surface};
  padding: 2px 6px;
  font-size: 11px;
  color: ${({ theme }) => theme.app.color.muted};

  svg {
    width: 12px;
    height: 12px;
  }
`;

export const NotDelivered = styled.p`
  margin: 4px 0 0;
  display: flex;
  align-items: flex-start;
  gap: 4px;
  max-width: 85%;
  font-size: 11px;
  color: ${({ theme }) => theme.app.color.criticalText};

  svg {
    margin-top: 1px;
    width: 12px;
    height: 12px;
    flex-shrink: 0;
  }
`;

export const Meta = styled.div`
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const TraceLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 2px;
  color: ${({ theme }) => theme.app.color.accent};
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
  svg {
    width: 12px;
    height: 12px;
  }
`;
