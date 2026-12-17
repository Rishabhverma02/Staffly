"use client";

import Link from "next/link";
import styled from "styled-components";
import { visuallyHidden } from "@/components/ui";
import { alpha } from "@/styles";

export const DropZone = styled.label<{ $dragging?: boolean }>`
  display: flex;
  cursor: pointer;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: ${({ theme }) => theme.app.radius.lg};
  border: 1px dashed ${({ $dragging, theme }) => ($dragging ? theme.app.color.accent : theme.app.color.border)};
  background: ${({ theme }) => theme.app.color.surface};
  padding: 32px 24px;
  text-align: center;

  &:hover {
    border-color: ${({ $dragging, theme }) => ($dragging ? theme.app.color.accent : alpha(theme.app.color.accent, 0.5))};
  }
  & > svg {
    width: 24px;
    height: 24px;
    color: ${({ theme }) => theme.app.color.muted};
  }
`;

export const DropTitle = styled.span`
  margin-top: 8px;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
`;

export const DropHint = styled.span`
  margin-top: 4px;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

export const FileInput = styled.input`
  ${visuallyHidden}
`;

export const InlineLink = styled(Link)`
  font-weight: 500;
  color: ${({ theme }) => theme.app.color.accent};
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;
