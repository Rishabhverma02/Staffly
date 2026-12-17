"use client";

import Link from "next/link";
import styled from "styled-components";
import { alpha } from "@/styles";

export const QuestionItem = styled.li`
  display: flex;
  justify-content: center;
`;

export const QuestionNote = styled.p`
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: ${({ theme }) => theme.app.radius.pill};
  border: 1px dashed ${({ theme }) => theme.app.color.warning};
  background: ${({ theme }) => alpha(theme.app.color.warningSoft, 0.4)};
  padding: 4px 12px;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.warningText};

  svg {
    width: 14px;
    height: 14px;
  }
`;

export const AnswerLink = styled(Link)`
  color: ${({ theme }) => theme.app.color.accent};
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;
