"use client";

import styled from "styled-components";
import { Card } from "@/components/ui";

export const ErrorCard = styled(Card)`
  max-width: 448px;
  margin: 48px auto 0;
  padding: 24px;
  text-align: center;

  > svg {
    width: 24px;
    height: 24px;
    margin: 0 auto;
    color: ${({ theme }) => theme.app.color.critical};
  }
  h1 {
    margin: 12px 0 0;
    font-size: 16px;
    font-weight: 600;
  }
  p {
    margin: 4px 0 16px;
    font-size: 14px;
    line-height: 20px;
    color: ${({ theme }) => theme.app.color.muted};
  }
  button svg { width: 14px; height: 14px; }
`;
