"use client";

import styled from "styled-components";
import { Card } from "@/components/ui";

export const Tile = styled(Card)`
  padding: 16px;
`;

export const Label = styled.p`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Value = styled.p`
  margin: 6px 0 0;
  font-size: 24px;
  line-height: 32px;
  font-weight: 600;
  letter-spacing: -0.025em;
`;

export const DeltaRow = styled.p`
  margin: 4px 0 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  line-height: 16px;
`;

// The arrow carries the direction, so colour is never the only cue.
export const Change = styled.span<{ $good: boolean }>`
  display: inline-flex;
  align-items: center;
  font-weight: 500;
  color: ${({ $good, theme }) => ($good ? theme.app.color.goodText : theme.app.color.criticalText)};

  svg {
    width: 14px;
    height: 14px;
  }
`;

export const Muted = styled.span`
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Note = styled(Label)`
  margin-top: 4px;
`;
