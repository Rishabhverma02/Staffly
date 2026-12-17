"use client";

import styled, { css } from "styled-components";

// Text inputs. Width and margins come from where they are placed, not from here.
export const fieldStyles = css`
  margin: 0;
  border-radius: ${({ theme }) => theme.app.radius.md};
  border: 1px solid ${({ theme }) => theme.app.color.border};
  background: ${({ theme }) => theme.app.color.surface};
  padding: 0 12px;
  font: inherit;
  font-size: 14px;
  line-height: 20px;
  color: inherit;
  outline: none;

  &::placeholder {
    color: ${({ theme }) => theme.app.color.muted};
    opacity: 1;
  }
  &:focus {
    border-color: ${({ theme }) => theme.app.color.accent};
  }
`;

export const TextInput = styled.input`
  ${fieldStyles}
  height: 36px;
`;

export const TextArea = styled.textarea`
  ${fieldStyles}
  display: block;
  min-height: 36px;
  padding: 8px 12px;
  resize: none;
`;

export const FieldLabel = styled.label`
  display: block;
  font-size: 12px;
  line-height: 16px;
  color: ${({ theme }) => theme.app.color.muted};
`;

/** A message that something failed, read out as soon as it appears. */
export const ErrorText = styled.p.attrs({ role: "alert" })<{ $small?: boolean }>`
  margin: 0;
  font-size: ${({ $small }) => ($small ? "12px" : "14px")};
  line-height: ${({ $small }) => ($small ? "16px" : "20px")};
  color: ${({ theme }) => theme.app.color.criticalText};
`;
