// Colours, sizes and breakpoints shared by every website component
// (read with ${({ theme }) => theme.color.ink}).
export const theme = {
  color: {
    ink: "#0d0e12", // headings, primary buttons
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
    chat: "#efeae2",
    chatOut: "#d9fdd3",
    whatsapp: "#075e54",
  },
  font: {
    sans: "var(--font-site-sans), system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    mono: "var(--font-site-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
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
} as const;

export type Theme = typeof theme;
