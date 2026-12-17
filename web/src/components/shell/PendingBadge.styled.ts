"use client";

import styled from "styled-components";

export const Count = styled.span`
  padding: 0 6px;
  border-radius: 999px;
  background: ${({ theme }) => theme.app.color.accent};
  color: ${({ theme }) => theme.app.color.accentFg};
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
`;
