"use client";

import styled from "styled-components";

// Label-and-value rows, such as a lead's qualification answers.

export const Facts = styled.dl<{ $gap: number }>`
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ $gap }) => $gap}px;
  font-size: 14px;
  line-height: 20px;
`;

export const Fact = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 12px;

  dt {
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

/** A value, or a muted, italic placeholder when there isn't one yet. */
export const FactValue = styled.dd<{ $missing?: boolean }>`
  margin: 0;
  text-align: right;
  ${({ $missing, theme }) => $missing && `color: ${theme.app.color.muted}; font-style: italic;`}
`;

export const PanelHeading = styled.h3`
  margin: 24px 0 8px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: ${({ theme }) => theme.app.color.muted};
`;
