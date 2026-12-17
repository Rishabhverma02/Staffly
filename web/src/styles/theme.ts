import { appColor } from "./appPalette";

// Colours, sizes and breakpoints for every styled component.
// The website uses the top-level values; the dashboard uses theme.app (it has light and dark modes).
// Read them in styles: ${({ theme }) => theme.color.ink}. Never type a colour into a component.
export const theme = {
  color: {
    ink: "#0d0e12", // headings, primary buttons
    inkHover: "#2a2c33",
    text: "#3c4043", // body copy
    muted: "#5f6368", // secondary copy
    faint: "#9aa0a6", // captions, dates
    line: "#e8eaed", // hairlines and card borders
    lineStrong: "#dadce0",
    surface: "#f8f9fa", // light panels
    surfaceStrong: "#f1f3f4",
    white: "#ffffff",
    night: "#0d0e12", // dark sections
    nightSoft: "#1a1c22",
    nightLine: "rgba(255, 255, 255, 0.1)",
    brand: "#2563eb", // logo blue
    brandDark: "#1d4ed8",
    brandSoft: "#eef3ff",
    violet: "#7c3aed",
    teal: "#0ea5a4",
    amber: "#f59e0b",
    sky: "#7dd3fc", // accents on dark sections
    linkOnNight: "#93c5fd",
    linkOnNightHover: "#bfdbfe",
    chat: "#efeae2", // WhatsApp chat illustration
    chatOut: "#d9fdd3",
    chatInk: "#111b21",
    chatMeta: "#667781",
    whatsapp: "#075e54",
  },
  // Status pills: always shown with a label, never colour alone.
  status: {
    green: { bg: "#e6f6ec", fg: "#137333" },
    blue: { bg: "#e8f0fe", fg: "#1a56db" },
    amber: { bg: "#fef3e0", fg: "#b45309" },
  },
  // Avatar backgrounds, picked by position.
  avatar: ["#2563eb", "#7c3aed", "#0ea5a4", "#f59e0b"],
  // The hero's drifting dashes.
  particles: ["#2563eb", "#7c3aed", "#0ea5a4", "#60a5fa", "#a78bfa"],
  // The three dots on the illustrated app window.
  windowDots: [
    { fill: "#f25d58", edge: "#ee2f29" },
    { fill: "#f8bc3c", edge: "#f8b420" },
    { fill: "#44cb4e", edge: "#23ca2e" },
  ],
  font: {
    // Both root layouts load Geist into these variables.
    sans: "var(--font-body), system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    mono: "var(--font-code), ui-monospace, SFMono-Regular, Menlo, monospace",
  },
  gradient: "linear-gradient(100deg, #2563eb 0%, #7c3aed 50%, #0ea5a4 100%)",
  maxWidth: "1200px",
  radius: { sm: "12px", md: "20px", lg: "28px", pill: "999px" },
  shadow: {
    card: "0 1px 2px rgba(13, 14, 18, 0.04), 0 8px 24px -12px rgba(13, 14, 18, 0.12)",
    float: "0 2px 4px rgba(13, 14, 18, 0.04), 0 32px 64px -24px rgba(13, 14, 18, 0.28)",
  },
  header: "72px",
  tablet: "@media (max-width: 960px)",
  mobile: "@media (max-width: 640px)",

  // The dashboard.
  app: {
    color: appColor, // var(--…) references, so light and dark switch without a re-render
    radius: { sm: "6px", md: "8px", lg: "12px", pill: "999px" },
    shadow: {
      sm: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
      lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
    },
    sidebar: "240px",
    topbar: "56px",
    content: "1280px",
    // Mobile first: each adds a layout from that width up. Same widths as Tailwind's sm/md/lg/xl.
    sm: "@media (min-width: 640px)",
    md: "@media (min-width: 768px)", // sidebar appears
    lg: "@media (min-width: 1024px)",
    xl: "@media (min-width: 1280px)",
  },
} as const;

export type Theme = typeof theme;
export type StatusTone = keyof Theme["status"];

/**
 * A theme colour at the given opacity, for glows and see-through layers: alpha(theme.color.brand, 0.2).
 * Works for website colours (#rrggbb) and dashboard colours (var(--…)).
 */
export function alpha(color: string, opacity: number): string {
  if (!color.startsWith("#")) return `color-mix(in srgb, ${color} ${opacity * 100}%, transparent)`;
  const n = parseInt(color.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${opacity})`;
}
