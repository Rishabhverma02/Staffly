import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Unmount rendered components between tests (Vitest globals are off, so this isn't automatic).
afterEach(cleanup);

// jsdom has no layout engine, so no ResizeObserver. Charts measure their width with it; in tests they
// simply never get a size, which is fine for checking labels and text.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
