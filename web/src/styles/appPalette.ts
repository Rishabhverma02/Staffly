// The dashboard's colours, light and dark. AppGlobalStyle writes them as CSS variables
// (--bg, --surface…) on <html>, switched by its data-theme attribute; components read them through
// theme.app.color, which holds var(--…) references. So dark mode needs no re-render and never flashes.

export const appPalette = {
  light: {
    bg: "#f9f9f9",
    surface: "#ffffff",
    subtle: "#f2f2f3",
    border: "rgba(11, 11, 11, 0.1)",
    fg: "#191919",
    muted: "#666666",
    accent: "#257de0",
    accentSoft: "#e6f0fc",
    accentFg: "#ffffff",
    // Status colours: always paired with an icon or label, never colour alone.
    good: "#0aac23",
    goodText: "#006c10",
    goodSoft: "#e5f6e8",
    warning: "#fbb315",
    warningText: "#8a5a00",
    warningSoft: "#fff4dc",
    critical: "#dc3c3d",
    criticalText: "#b42324",
    criticalSoft: "#fde8e8",
    // Chart chrome.
    chartGrid: "#e7e7e7",
    chartAxis: "#c2c2c2",
    series1: "#257de0",
  },
  dark: {
    bg: "#0b0b0b",
    surface: "#191919",
    subtle: "#232323",
    border: "rgba(255, 255, 255, 0.1)",
    fg: "#efefef",
    muted: "#9c9c9c",
    accent: "#338ced",
    accentSoft: "#13263d",
    accentFg: "#ffffff",
    good: "#0aac23",
    goodText: "#53c556",
    goodSoft: "#10291a",
    warning: "#fbb315",
    warningText: "#fbc54a",
    warningSoft: "#2e2410",
    critical: "#dc3c3d",
    criticalText: "#f07a7a",
    criticalSoft: "#331616",
    chartGrid: "#303030",
    chartAxis: "#474747",
    series1: "#338ced",
  },
} as const;

export type AppColor = keyof (typeof appPalette)["light"];

/** The CSS variable for a colour: accentSoft → --accent-soft, series1 → --series-1. */
export const cssVarName = (key: string) =>
  "--" + key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()).replace(/(\d+)/g, "-$1");

/** var(--…) references to put in styles: appColor.accentSoft is "var(--accent-soft)". */
export const appColor = Object.fromEntries(
  Object.keys(appPalette.light).map((k) => [k, `var(${cssVarName(k)})`]),
) as Record<AppColor, string>;

/** "--bg: #f9f9f9; --surface: …" for one mode, to put in a stylesheet. */
export const paletteDeclarations = (mode: keyof typeof appPalette) =>
  Object.entries(appPalette[mode])
    .map(([k, v]) => `${cssVarName(k)}: ${v};`)
    .join("\n");
