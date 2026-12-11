"use client";

import Link from "next/link";
import styled, { css } from "styled-components";

// Building blocks shared by every website page.

export const Container = styled.div<{ $narrow?: boolean }>`
  width: 100%;
  max-width: ${({ $narrow, theme }) => ($narrow ? "880px" : theme.maxWidth)};
  margin: 0 auto;
  padding: 0 32px;

  ${({ theme }) => theme.mobile} {
    padding: 0 20px;
  }
`;

type Variant = "primary" | "secondary" | "light" | "ghost";
export type ButtonProps = { $variant?: Variant; $size?: "md" | "lg" };

const variants = {
  primary: css`
    background: ${({ theme }) => theme.color.ink};
    color: ${({ theme }) => theme.color.white};
    &:hover { background: #2a2c33; color: ${({ theme }) => theme.color.white}; }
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
    &:hover { background: rgba(255, 255, 255, 0.08); color: ${({ theme }) => theme.color.white}; }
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

export const Actions = styled.div<{ $center?: boolean }>`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: ${({ $center }) => ($center ? "center" : "flex-start")};
`;

export const Section = styled.section<{ $tone?: "white" | "surface" | "night" }>`
  position: relative;
  padding: 128px 0;
  background: ${({ $tone, theme }) =>
    $tone === "night" ? theme.color.night : $tone === "surface" ? theme.color.surface : theme.color.white};
  color: ${({ $tone }) => ($tone === "night" ? "rgba(255, 255, 255, 0.72)" : "inherit")};

  ${({ $tone }) =>
    $tone === "night" &&
    css`
      h2, h3, h4 { color: #fff; }
    `}

  ${({ theme }) => theme.tablet} {
    padding: 96px 0;
  }
  ${({ theme }) => theme.mobile} {
    padding: 72px 0;
  }
`;

export const Eyebrow = styled.p<{ $onDark?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 20px;
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${({ $onDark }) => ($onDark ? "rgba(255, 255, 255, 0.6)" : "#5f6368")};

  &::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${({ theme }) => theme.gradient};
  }
`;

export const SectionTitle = styled.h2`
  font-size: clamp(34px, 4.6vw, 56px);
  margin: 0 0 20px;
  max-width: 820px;
`;

export const Lead = styled.p`
  font-size: clamp(17px, 1.6vw, 20px);
  line-height: 1.55;
  color: inherit;
  opacity: 0.9;
  margin: 0;
  max-width: 640px;
`;

export const SectionHead = styled.header<{ $center?: boolean }>`
  margin-bottom: 64px;
  ${({ $center }) =>
    $center &&
    css`
      text-align: center;
      ${SectionTitle}, ${Lead} { margin-left: auto; margin-right: auto; }
    `}

  ${({ theme }) => theme.mobile} {
    margin-bottom: 40px;
  }
`;

export const GradientText = styled.span`
  background: ${({ theme }) => theme.gradient};
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
`;

// Fades content in as it scrolls into view, in browsers that support scroll-driven animations.
// Elsewhere the content is simply shown.
export const Reveal = styled.div<{ $delay?: number }>`
  @supports (animation-timeline: view()) {
    @keyframes site-reveal {
      from { opacity: 0; transform: translateY(24px); }
      to { opacity: 1; transform: none; }
    }
    animation: site-reveal linear both;
    animation-timeline: view();
    animation-range: entry ${({ $delay }) => 5 + ($delay ?? 0) * 5}% cover 28%;
  }
`;
