"use client";

import { createGlobalStyle } from "styled-components";
import { alpha } from "./theme";

// Base styles for the website: box sizing, fonts, links, focus rings, reduced motion.
export const SiteGlobalStyle = createGlobalStyle`
  *, *::before, *::after { box-sizing: border-box; }
  html { scroll-behavior: smooth; scroll-padding-top: ${({ theme }) => theme.header}; }
  body {
    margin: 0;
    font-family: ${({ theme }) => theme.font.sans};
    font-size: 16px;
    color: ${({ theme }) => theme.color.text};
    background: ${({ theme }) => theme.color.white};
    line-height: 1.6;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: optimizeLegibility;
  }
  h1, h2, h3, h4 {
    color: ${({ theme }) => theme.color.ink};
    font-weight: 500;
    letter-spacing: -0.025em;
    line-height: 1.15;
    text-wrap: balance;
  }
  p { text-wrap: pretty; }
  a { color: ${({ theme }) => theme.color.brand}; text-underline-offset: 3px; }
  a:hover { color: ${({ theme }) => theme.color.brandDark}; }
  img, svg { display: block; max-width: 100%; }
  ::selection { background: ${({ theme }) => alpha(theme.color.brand, 0.15)}; color: ${({ theme }) => theme.color.ink}; }
  :focus-visible { outline: 2px solid ${({ theme }) => theme.color.brand}; outline-offset: 3px; border-radius: 4px; }

  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    *, *::before, *::after { animation: none !important; transition: none !important; }
  }
`;
