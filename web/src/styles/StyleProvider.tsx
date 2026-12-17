"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { StyledComponentsRegistry } from "./StyledComponentsRegistry";
import { theme } from "./theme";

// Wrap a root layout's body in this: server-side style collection and the theme.
// Put that app's global style inside it: <SiteGlobalStyle /> or <AppGlobalStyle />.
export function StyleProvider({ children }: { children: ReactNode }) {
  return (
    <StyledComponentsRegistry>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </StyledComponentsRegistry>
  );
}
