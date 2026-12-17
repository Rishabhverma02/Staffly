"use client";

import styled from "styled-components";
import { alpha } from "@/styles";

// One setting: its name (and a hint) on the left, its value on the right.
export const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
`;

export const Label = styled.p`
  margin: 0;
  font-size: 14px;
  line-height: 20px;
`;

export const Hint = styled.p`
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Value = styled.span`
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
`;

// An industry template: the active one tinted, the others faded.
export const Template = styled.div<{ $active?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-radius: ${({ theme }) => theme.app.radius.md};
  border: 1px solid ${({ $active, theme }) => ($active ? alpha(theme.app.color.accent, 0.4) : theme.app.color.border)};
  background: ${({ $active, theme }) => ($active ? alpha(theme.app.color.accentSoft, 0.4) : "transparent")};
  padding: 12px 16px;
  ${({ $active }) => !$active && "margin-top: 8px; opacity: 0.7;"}

  p:first-child {
    font-weight: 500;
  }
`;

// A connected tool.
export const Tool = styled.li`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;

  & > svg {
    width: 16px;
    height: 16px;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const ToolText = styled.div`
  min-width: 0;
  flex: 1 1 0%;
`;

// What a tool is connected to, on one line under its name.
export const ToolDetail = styled.p`
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;
