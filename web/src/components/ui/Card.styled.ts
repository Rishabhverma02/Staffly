"use client";

import styled, { css } from "styled-components";
import { alpha } from "@/styles";

export const CardBox = styled.div<{ $interactive?: boolean }>`
  border-radius: ${({ theme }) => theme.app.radius.lg};
  border: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.surface};

  ${({ $interactive, theme }) =>
    $interactive &&
    css`
      transition: border-color 0.15s ease;
      &:hover { border-color: ${alpha(theme.app.color.accent, 0.4)}; }
    `}
`;

// No bottom padding: the body below spaces itself (and a caller may add its own).
export const CardHeaderBox = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-top: 16px;
  padding-left: 20px;
  padding-right: 20px;
`;

// Own pieces rather than "h2" and "p" rules on the header, so nothing leaks into the action slot.
export const CardTitle = styled.h2`
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
`;

export const CardDescription = styled.p`
  margin: 2px 0 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const CardBody = styled.div`
  padding: 20px;
`;
