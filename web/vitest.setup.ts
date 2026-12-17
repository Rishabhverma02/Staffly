import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { afterEach, vi } from "vitest";
import { theme } from "@/styles/theme";

// Every render gets the styled-components theme, as StyleProvider gives it in the app,
// so tests can use plain render() from @testing-library/react.
vi.mock("@testing-library/react", async (importOriginal) => {
  const rtl = await importOriginal<typeof import("@testing-library/react")>();
  const Wrapper = ({ children }: { children: ReactNode }) => createElement(ThemeProvider, { theme }, children);
  return {
    ...rtl,
    render: ((ui: ReactNode, options?: Parameters<typeof rtl.render>[1]) =>
      rtl.render(ui, { wrapper: Wrapper, ...options })) as typeof rtl.render,
  };
});

// Unmount rendered components between tests (Vitest globals are off, so this isn't automatic).
afterEach(cleanup);

// jsdom has no layout engine, so no ResizeObserver. Charts measure their width with it; in tests they
// simply never get a size, which is fine for checking labels and text.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
