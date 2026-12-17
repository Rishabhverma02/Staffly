"use client";

import styled from "styled-components";
import { Container } from "@/components/site";
import { alpha } from "@/styles";

// Styles for the policy pages: title block, layout, and the policy text.

export const Masthead = styled.header`
  /* Starts under the see-through header, so the tint runs to the top of the page. */
  margin-top: calc(-1 * ${({ theme }) => theme.header});
  padding: calc(${({ theme }) => theme.header} + 96px) 0 64px;
  border-bottom: 1px solid ${({ theme }) => theme.color.line};
  background:
    radial-gradient(50% 120% at 100% 0%, ${({ theme }) => alpha(theme.color.violet, 0.08)}, transparent 70%),
    radial-gradient(50% 120% at 0% 0%, ${({ theme }) => alpha(theme.color.brand, 0.08)}, transparent 70%);

  h1 {
    margin: 0 0 20px;
    font-size: clamp(40px, 6vw, 72px);
    letter-spacing: -0.04em;
    line-height: 1.02;
  }

  ${({ theme }) => theme.mobile} {
    padding: calc(${({ theme }) => theme.header} + 56px) 0 40px;
  }
`;

export const Intro = styled.p`
  max-width: 680px;
  margin: 0 0 28px;
  font-size: 19px;
  line-height: 1.55;
  color: ${({ theme }) => theme.color.muted};
`;

export const Meta = styled.p`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 6px 14px;
  border-radius: ${({ theme }) => theme.radius.pill};
  background: ${({ theme }) => theme.color.surfaceStrong};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: 13px;
  color: ${({ theme }) => theme.color.muted};
`;

export const Layout = styled(Container)`
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 80px;
  padding-top: 64px;
  padding-bottom: 128px;

  ${({ theme }) => theme.tablet} {
    grid-template-columns: minmax(0, 1fr);
    gap: 40px;
    padding-top: 40px;
    padding-bottom: 96px;
  }
`;

export const Body = styled.article`
  max-width: 720px;
  font-size: 17px;
  line-height: 1.7;
  color: ${({ theme }) => theme.color.text};

  section {
    padding: 0 0 40px;
    margin: 0 0 40px;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }
  section:last-child { border-bottom: 0; margin-bottom: 0; }

  h2 {
    margin: 0 0 16px;
    font-size: clamp(22px, 2.4vw, 28px);
    letter-spacing: -0.02em;
  }
  p { margin: 0 0 16px; }
  p:last-child { margin-bottom: 0; }
  ul, ol { margin: 0 0 16px; padding-left: 22px; }
  li { margin-bottom: 8px; padding-left: 4px; }
  li::marker { color: ${({ theme }) => theme.color.faint}; }
  strong { color: ${({ theme }) => theme.color.ink}; font-weight: 500; }
`;
