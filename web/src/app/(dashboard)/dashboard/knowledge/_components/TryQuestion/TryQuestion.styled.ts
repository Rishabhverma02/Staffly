"use client";

import styled from "styled-components";
import { FieldLabel } from "@/components/ui";

export const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const QuestionForm = styled.form`
  display: flex;
  align-items: flex-end;
  gap: 8px;
`;

export const QuestionLabel = styled(FieldLabel)`
  flex: 1 1 0%;
`;

export const Passages = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const Detail = styled.p`
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const Passage = styled.figure`
  margin: 0;
  border-radius: ${({ theme }) => theme.app.radius.md};
  border: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.surface};
  padding: 12px;

  figcaption {
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
  }
`;

// At most four lines of the passage, keeping its line breaks.
export const PassageText = styled.p`
  margin: 4px 0 0;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  overflow: hidden;
  white-space: pre-line;
  font-size: 14px;
  line-height: 20px;
  color: ${({ theme }) => theme.app.color.muted};
`;
