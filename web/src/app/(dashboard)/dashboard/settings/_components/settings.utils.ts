import type { Persona, VisitHours } from "@/lib/types";
import type { ConnectOutcome } from "./CalendarConnection/CalendarConnection.types";

/** What a customer would read, so the owner can hear the voice they're choosing. */
export function samplePhrase({ name, gender, tone, emojis }: Persona, business: string): string {
  const woman = gender === "female";
  const hello = tone === "friendly" ? `Hi! Main ${name}` : `Namaste, main ${name}`;
  const end = emojis && tone === "friendly" ? " 🙂" : ".";
  return `${hello}, ${business} se. Main details check ${woman ? "karti" : "karta"} hoon aur aapko ${woman ? "batati" : "batata"} hoon${end}`;
}

/** How many visits fit in a day with these hours: shown so the owner sees what they're choosing. */
export function slotsPerDay(hours: Pick<VisitHours, "start" | "end" | "slotMinutes">): number {
  const minutes = (clock: string) => {
    const [h, m] = clock.split(":").map(Number);
    return h * 60 + (m || 0);
  };
  return Math.max(0, Math.floor((minutes(hours.end) - minutes(hours.start)) / hours.slotMinutes));
}

/** "30 min", "1 hour", "2 hours". */
export function slotLengthLabel(minutes: number): string {
  return minutes < 60 ? `${minutes} min` : `${minutes / 60} hour${minutes > 60 ? "s" : ""}`;
}

/** What happened when Google sent the owner back, read from the page address. */
export function calendarOutcome(params: Record<string, string | string[] | undefined>): ConnectOutcome | undefined {
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : undefined);
  if (one("calendar") === "connected") return { ok: true, copied: Number(one("copied") ?? 0) };
  if (one("calendar") === "error") return { ok: false, reason: one("reason") ?? "Google didn't connect" };
  return undefined;
}
