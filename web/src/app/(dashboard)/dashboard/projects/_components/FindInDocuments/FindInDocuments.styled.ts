"use client";

import styled from "styled-components";

export const Outcome = styled.p<{ $failed?: boolean }>`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ $failed, theme }) => ($failed ? theme.app.color.criticalText : theme.app.color.muted)};
`;
