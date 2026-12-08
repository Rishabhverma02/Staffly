// Showing visits: days and times in the business's time zone, statuses in plain words.

import { BUSINESS_TIME_ZONE } from "./format";
import type { Booking, BookingStatus } from "./types";

export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const VISIT_STATUS: Record<BookingStatus, { label: string; tone: "accent" | "neutral" | "good" | "critical" }> = {
  confirmed: { label: "Confirmed", tone: "accent" },
  done: { label: "Done", tone: "good" },
  no_show: { label: "No-show", tone: "critical" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

/** "2026-12-09" for a moment, in the business's time zone. */
export function localDate(iso: string | Date): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: BUSINESS_TIME_ZONE });
}

/** "11:00 am". */
export function visitTime(iso: string): string {
  return new Date(iso)
    .toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: BUSINESS_TIME_ZONE })
    .toLowerCase();
}

/** "Today · Tue 8 Dec", "Tomorrow · Wed 9 Dec", or "Sat 12 Dec". */
export function visitDay(day: string, now: Date): string {
  const date = new Date(`${day}T00:00:00Z`);
  const label = `${DAY_NAMES[(date.getUTCDay() + 6) % 7]} ${date.getUTCDate()} ${date.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}`;
  const today = localDate(now);
  const tomorrow = localDate(new Date(new Date(`${today}T00:00:00Z`).getTime() + 36 * 3600_000));
  if (day === today) return `Today · ${label}`;
  if (day === tomorrow) return `Tomorrow · ${label}`;
  return label;
}

/** Visits grouped by their local day, in the order given. */
export function byDay(visits: Booking[]): { day: string; visits: Booking[] }[] {
  const groups: { day: string; visits: Booking[] }[] = [];
  for (const visit of visits) {
    const day = localDate(visit.startsAt);
    const last = groups.at(-1);
    if (last?.day === day) last.visits.push(visit);
    else groups.push({ day, visits: [visit] });
  }
  return groups;
}
