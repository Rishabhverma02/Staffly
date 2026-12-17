"use client";

import { Loader2 } from "lucide-react";
import styled, { keyframes } from "styled-components";

export const Empty = styled.p`
  margin: 0;
  padding: 40px 16px;
  text-align: center;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Summary = styled.div`
  border-bottom: 1px solid ${({ theme }) => theme.app.color.border};
  padding: 12px 16px;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const DocumentRow = styled.tr`
  vertical-align: top;
`;

export const DocumentName = styled.span`
  display: flex;
  align-items: center;
  gap: 8px;

  svg {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const DocumentError = styled.p`
  margin: 4px 0 0;
  padding-left: 24px;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.criticalText};
`;

// The delete button's cell sits tighter than the others, so the button lines up with the text.
export const ActionCell = styled.td`
  && {
    padding: 6px 8px;
  }
  text-align: right;
`;

export const DeleteWrap = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
`;

export const DeleteError = styled.span`
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.criticalText};
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

export const Spinner = styled(Loader2)`
  animation: ${spin} 1s linear infinite;
`;
