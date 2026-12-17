"use client";

import styled from "styled-components";

// The small box that appears over a chart on hover or focus. Each chart places it.
export const Tooltip = styled.div`
  position: absolute;
  z-index: 10;
  pointer-events: none;
  border-radius: ${({ theme }) => theme.app.radius.md};
  border: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.surface};
  padding: 6px 10px;
  font-size: 12px;
  line-height: 16px;
  box-shadow: ${({ theme }) => theme.app.shadow.sm};

  p {
    margin: 0;
  }
`;

export const TipValue = styled.span`
  font-weight: 500;
`;

export const TipMuted = styled.span`
  color: ${({ theme }) => theme.app.color.muted};
`;
