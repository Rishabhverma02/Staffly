import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { appColor, appPalette, cssVarName, paletteDeclarations } from "./appPalette";
import { alpha } from "./theme";

describe("dashboard palette", () => {
  it("names CSS variables in kebab case", () => {
    expect(cssVarName("bg")).toBe("--bg");
    expect(cssVarName("accentSoft")).toBe("--accent-soft");
    expect(cssVarName("series1")).toBe("--series-1");
  });

  it("gives light and dark the same colours", () => {
    expect(Object.keys(appPalette.dark).sort()).toEqual(Object.keys(appPalette.light).sort());
  });

  it("refers to colours through CSS variables, so dark mode needs no re-render", () => {
    expect(appColor.accentSoft).toBe("var(--accent-soft)");
    expect(paletteDeclarations("dark")).toContain(`--bg: ${appPalette.dark.bg};`);
  });

  // While Tailwind is still in use, globals.css maps its colours to these variables.
  it("defines every variable that globals.css reads", () => {
    const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
    const used = new Set([...css.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]));
    const defined = new Set(Object.keys(appPalette.light).map(cssVarName));
    const fonts = ["--font-body", "--font-code"];
    const missing = [...used].filter((v) => !defined.has(v) && !fonts.includes(v));
    expect(missing).toEqual([]);
  });
});

describe("alpha", () => {
  it("turns a hex colour into rgba", () => {
    expect(alpha("#ff8000", 0.5)).toBe("rgba(255, 128, 0, 0.5)");
  });

  it("mixes a CSS variable with transparent", () => {
    expect(alpha("var(--accent)", 0.4)).toBe("color-mix(in srgb, var(--accent) 40%, transparent)");
  });
});
