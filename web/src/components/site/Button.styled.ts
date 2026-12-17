"use client";

import Link from "next/link";
import styled, { css } from "styled-components";
import { alpha } from "@/styles";

// Pill-shaped buttons. Use ButtonLink for links; for a <button>, write styled.button<ButtonProps>`${buttonStyles}`.

type Variant = "primary" | "secondary" | "light" | "ghost";
export type ButtonProps = { $variant?: Variant; $size?: "md" | "lg" };

const variants = {
  primary: css`
    background: ${({ theme }) => theme.color.ink};
    color: ${({ theme }) => theme.color.white};
    &:hover { background: ${({ theme }) => theme.color.inkHover}; color: ${({ theme }) => theme.color.white}; }
  `,
  secondary: css`
    background: ${({ theme }) => theme.color.surfaceStrong};
    color: ${({ theme }) => theme.color.ink};
    &:hover { background: ${({ theme }) => theme.color.line}; color: ${({ theme }) => theme.color.ink}; }
  `,
  light: css`
    background: ${({ theme }) => theme.color.white};
    color: ${({ theme }) => theme.color.ink};
    &:hover { background: ${({ theme }) => theme.color.surfaceStrong}; color: ${({ theme }) => theme.color.ink}; }
  `,
  ghost: css`
    background: transparent;
    color: ${({ theme }) => theme.color.white};
    box-shadow: inset 0 0 0 1px ${({ theme }) => theme.color.nightLine};
    &:hover { background: ${({ theme }) => alpha(theme.color.white, 0.08)}; color: ${({ theme }) => theme.color.white}; }
  `,
};

export const buttonStyles = css<ButtonProps>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: ${({ $size }) => ($size === "lg" ? "52px" : "44px")};
  padding: 0 ${({ $size }) => ($size === "lg" ? "28px" : "20px")};
  border: 0;
  border-radius: ${({ theme }) => theme.radius.pill};
  font: inherit;
  font-size: ${({ $size }) => ($size === "lg" ? "16px" : "15px")};
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;

  &:active { transform: scale(0.98); }
  svg { width: 18px; height: 18px; transition: transform 0.2s ease; }
  &:hover svg { transform: translateX(2px); }

  ${({ $variant }) => variants[$variant ?? "primary"]}
`;

export const ButtonLink = styled(Link)<ButtonProps>`
  ${buttonStyles}
`;
