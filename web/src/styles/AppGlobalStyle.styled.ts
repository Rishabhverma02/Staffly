"use client";

import { createGlobalStyle } from "styled-components";
import { paletteDeclarations } from "./appPalette";

// Base styles for the dashboard: the light and dark colour variables, page colours and font.
// The theme script in the dashboard's root layout sets data-theme on <html> before the first paint.
export const AppGlobalStyle = createGlobalStyle`
  :root {
    color-scheme: light;
    ${paletteDeclarations("light")}
  }
  [data-theme="dark"] {
    color-scheme: dark;
    ${paletteDeclarations("dark")}
  }

  body {
    margin: 0;
    min-height: 100vh;
    font-family: ${({ theme }) => theme.font.sans};
    background: ${({ theme }) => theme.app.color.bg};
    color: ${({ theme }) => theme.app.color.fg};
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  /* Numbers that line up in columns and don't jump as they change. */
  .tabular { font-variant-numeric: tabular-nums; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
  }
`;
