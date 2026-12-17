"use client";

import styled from "styled-components";
import { Tooltip } from "./shared.styled";

export const Rows = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

export const Row = styled.li`
  position: relative;
  display: grid;
  grid-template-columns: 88px 1fr 36px;
  align-items: center;
  gap: 12px;
  border-radius: 6px;
  outline: none;

  &:focus-visible {
    box-shadow: 0 0 0 2px ${({ theme }) => theme.app.color.accent};
  }
`;

export const Stage = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Track = styled.div`
  height: 20px;
`;

// Square at the baseline, rounded at the data end. Dimmed while another bar is highlighted.
export const Bar = styled.div<{ $percent: number; $dimmed: boolean }>`
  height: 100%;
  width: ${({ $percent }) => $percent}%;
  min-width: 2px;
  border-radius: 0 4px 4px 0;
  background: ${({ theme }) => theme.app.color.series1};
  opacity: ${({ $dimmed }) => ($dimmed ? 0.55 : 1)};
  transition: opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1);
`;

export const Count = styled.span`
  text-align: right;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
`;

export const StepTip = styled(Tooltip)`
  top: 0;
  right: 0;
  transform: translateY(-100%);
`;
