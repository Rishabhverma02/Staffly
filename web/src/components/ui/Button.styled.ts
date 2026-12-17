"use client";

import styled, { css } from "styled-components";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md";

const variants = {
  primary: css`
    background: ${({ theme }) => theme.app.color.accent};
    color: ${({ theme }) => theme.app.color.accentFg};
    &:hover { opacity: 0.9; }
  `,
  secondary: css`
    border: 1px solid ${({ theme }) => theme.app.color.border};
    background: ${({ theme }) => theme.app.color.surface};
    &:hover { background: ${({ theme }) => theme.app.color.subtle}; }
  `,
  ghost: css`
    &:hover { background: ${({ theme }) => theme.app.color.subtle}; }
  `,
  danger: css`
    border: 1px solid ${({ theme }) => theme.app.color.border};
    background: ${({ theme }) => theme.app.color.surface};
    color: ${({ theme }) => theme.app.color.criticalText};
    &:hover { background: ${({ theme }) => theme.app.color.criticalSoft}; }
  `,
};

const sizes = {
  sm: css`
    height: 32px;
    padding: 0 12px;
    font-size: 12px;
    line-height: 16px;
    svg { width: 14px; height: 14px; }
  `,
  md: css`
    height: 36px;
    padding: 0 16px;
    font-size: 14px;
    line-height: 20px;
    svg { width: 16px; height: 16px; }
  `,
};

/** Button look, also for links and file inputs that should look like buttons. */
export const buttonStyles = css<{ $variant: ButtonVariant; $size: ButtonSize }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  border-radius: ${({ theme }) => theme.app.radius.md};
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.app.color.accent};
    outline-offset: 2px;
  }
  &:disabled {
    pointer-events: none;
    opacity: 0.5;
  }
  svg { flex: none; }

  ${({ $variant }) => variants[$variant]}
  ${({ $size }) => sizes[$size]}
`;

export const ButtonBox = styled.button<{ $variant: ButtonVariant; $size: ButtonSize }>`
  ${buttonStyles}
`;
