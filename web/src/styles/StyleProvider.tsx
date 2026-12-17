"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { GlobalStyle } from "./GlobalStyle.styled";
import { StyledComponentsRegistry } from "./StyledComponentsRegistry";
import { theme } from "./theme";

// Wrap a root layout's body in this: server-side style collection, the theme and the global styles.
export function StyleProvider({ children }: { children: ReactNode }) {
  return (
    <StyledComponentsRegistry>
      <ThemeProvider theme={theme}>
        <GlobalStyle />
        {children}
      </ThemeProvider>
    </StyledComponentsRegistry>
  );
}
