// Display formatting. Pure functions: `now` is passed in, so output is predictable and testable.

import type { Delta } from "@/components/charts";

/** All tenants are Indian businesses for now (matches BUSINESS_TZ in the API). */
export const BUSINESS_TIME_ZONE = "Asia/Kolkata";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "just now", "4m ago", "3h ago", "2d ago", then a date such as "21 Nov". */
export function timeAgo(iso: string, now: Date): string {
  const then = new Date(iso);
  const ms = now.getTime() - then.getTime();
  if (ms < MINUTE) return "just now";
  if (ms < HOUR) return `${Math.floor(ms / MINUTE)}m ago`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)}h ago`;
  if (ms < 7 * DAY) return `${Math.floor(ms / DAY)}d ago`;
  return then.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: BUSINESS_TIME_ZONE });
}

/** Message time in the business's time zone, e.g. "10:31". */
export function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: BUSINESS_TIME_ZONE,
  });
}

/** A calendar day from the API ("2026-12-07") as a chart label ("7 Dec"). */
export function dayLabel(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** 14 → "14s", 125 → "2m 5s", 4800 → "1h 20m". Missing → "—". */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return "—";
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) {
    const s = seconds % 60;
    return s ? `${Math.floor(seconds / 60)}m ${s}s` : `${seconds / 60}m`;
  }
  const m = Math.floor((seconds % 3600) / 60);
  return m ? `${Math.floor(seconds / 3600)}h ${m}m` : `${seconds / 3600}h`;
}

/** "+919876543210" → "+91 98765 43210". Other countries are shown as stored. */
const LAKH = 100_000;

/** 85_00_000 → "₹85 L", 1_18_00_000 → "₹1.18 Cr": how prices are said in India. */
export function formatInr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "Price on request";
  const trim = (n: number, digits: number) => n.toFixed(digits).replace(/\.?0+$/, "");
  if (amount >= 100 * LAKH) return `₹${trim(amount / (100 * LAKH), 2)} Cr`;
  return `₹${trim(amount / LAKH, 1)} L`;
}

/** An exact amount, for AI costs and spend: 0.42 → "₹0.42", (1500, 0) → "₹1,500". */
export function formatRupees(amount: number, digits = 2): string {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/** 850 → "850ms", 1234 → "1.23s". */
export function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

/** "₹45 L – ₹52 L", or one price when only one is known. */
export function formatPriceRange(min: number | null, max: number | null): string {
  if (min === null && max === null) return "Price on request";
  if (min === null || max === null || min === max) return formatInr(min ?? max);
  return `${formatInr(min)} – ${formatInr(max)}`;
}

/** 2048 → "2 KB", 3_500_000 → "3.3 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const india = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return india ? `+91 ${india[1]} ${india[2]}` : phone;
}

/** What to call a lead: name, else phone, else email. */
export function leadLabel(lead: { name: string | null; phone: string | null; email?: string | null }): string {
  return lead.name || formatPhone(lead.phone) || lead.email || "Unknown lead";
}

/** 0.6 → "60%". Missing → "—". */
export function formatPercent(rate: number | null | undefined): string {
  return rate === null || rate === undefined ? "—" : `${Math.round(rate * 100)}%`;
}

/** Today against yesterday, as a stat-tile delta. None when there's nothing to compare with. */
export function changeVsYesterday(today: number, yesterday: number): Delta | undefined {
  if (yesterday === 0) return undefined;
  const change = Math.round(((today - yesterday) / yesterday) * 100);
  return {
    text: `${change > 0 ? "+" : change < 0 ? "−" : "±"}${Math.abs(change)}%`,
    direction: change < 0 ? "down" : "up",
    good: change >= 0,
    label: "vs yesterday",
  };
}
