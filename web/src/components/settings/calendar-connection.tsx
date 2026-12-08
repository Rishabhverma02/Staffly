"use client";

// The business's Google Calendar: connect it (Google's sign-in), see that visits are being copied, and
// any problem doing so. Staffly's Visits page stays the place to change visits.

import { CalendarCheck, CircleAlert } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { connectCalendarAction, disconnectCalendarAction, type ActionResult } from "@/lib/actions";
import { timeAgo } from "@/lib/format";
import type { CalendarStatus } from "@/lib/types";

/** What happened when Google sent the owner back (from the page address). */
export type ConnectOutcome = { ok: true; copied: number } | { ok: false; reason: string };

export function CalendarConnection({
  status,
  outcome,
  booking = "site visit",
}: {
  status: CalendarStatus;
  outcome?: ConnectOutcome;
  booking?: string;
}) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const connect = () => startTransition(async () => setResult(await connectCalendarAction()));

  if (!status.configured) {
    return (
      <p className="text-sm text-muted">
        Not set up on the server yet: add <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> to{" "}
        <code>api/.env</code> and restart the API. It&apos;s free; the steps are in the Getting started guide.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {outcome &&
        (outcome.ok ? (
          <p role="status" className="rounded-lg bg-good-soft px-3 py-2 text-sm text-good-text">
            Connected.{" "}
            {outcome.copied
              ? `${outcome.copied} upcoming ${booking}${outcome.copied === 1 ? "" : "s"} copied to the calendar.`
              : `New ${booking}s will appear in the calendar.`}
          </p>
        ) : (
          <p role="alert" className="rounded-lg bg-critical-soft px-3 py-2 text-sm text-critical-text">
            Couldn&apos;t connect: {outcome.reason}
          </p>
        ))}

      {status.connected ? (
        <div className="flex flex-wrap items-center gap-3">
          <CalendarCheck className="size-5 text-good-text" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm">
              {status.account ?? "Google account"} <Badge tone="good">Connected</Badge>
            </p>
            <p className="text-xs text-muted">
              Every {booking} the AI or your team books, moves or cancels is copied to its main calendar. Times
              you&apos;re busy there aren&apos;t offered to customers.
              {status.lastSyncedAt && ` Last copied ${timeAgo(status.lastSyncedAt, new Date())}.`}
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            disabled={pending}
            onClick={() => {
              if (window.confirm("Disconnect Google Calendar? Visits already in it stay there.")) {
                startTransition(async () => setResult(await disconnectCalendarAction()));
              }
            }}
          >
            Disconnect
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 text-sm text-muted">
            Sign in with the Google account whose calendar your team uses. Staffly asks only to see and change
            events.
          </p>
          <Button size="sm" variant="primary" disabled={pending} onClick={connect}>
            {pending ? "Opening Google…" : "Connect Google Calendar"}
          </Button>
        </div>
      )}

      {status.connected && status.lastError && (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-lg bg-critical-soft px-3 py-2">
          <CircleAlert className="size-4 text-critical-text" aria-hidden />
          <p className="min-w-0 flex-1 text-sm text-critical-text">{status.lastError}</p>
          <Button size="sm" disabled={pending} onClick={connect}>
            Connect again
          </Button>
        </div>
      )}
      {result && !result.ok && (
        <p role="alert" className="text-xs text-critical-text">
          {result.error}
        </p>
      )}
    </div>
  );
}
