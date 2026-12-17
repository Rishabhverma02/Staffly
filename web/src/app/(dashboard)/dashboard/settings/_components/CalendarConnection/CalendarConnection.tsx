"use client";

// The business's Google Calendar: connect it (Google's sign-in), see that visits are being copied, and
// any problem doing so. Staffly's Visits page stays the place to change visits.

import { CalendarCheck, CircleAlert } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import type { CalendarStatus } from "@/lib/types";
import { Note, Small, Stack } from "../shared.styled";
import { Account, Detail, Grow, GrowText, Line, Muted, SyncError } from "./CalendarConnection.styled";
import type { ConnectOutcome } from "./CalendarConnection.types";
import { useCalendarConnection } from "./useCalendarConnection";

export function CalendarConnection({
  status,
  outcome,
  booking = "site visit",
}: {
  status: CalendarStatus;
  outcome?: ConnectOutcome;
  booking?: string;
}) {
  const calendar = useCalendarConnection();

  if (!status.configured) {
    return (
      <Muted>
        Not set up on the server yet: add <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> to{" "}
        <code>api/.env</code> and restart the API. It&apos;s free; the steps are in the Getting started guide.
      </Muted>
    );
  }

  return (
    <Stack $gap={12}>
      {outcome &&
        (outcome.ok ? (
          <Note role="status" $tone="good">
            Connected.{" "}
            {outcome.copied
              ? `${outcome.copied} upcoming ${booking}${outcome.copied === 1 ? "" : "s"} copied to the calendar.`
              : `New ${booking}s will appear in the calendar.`}
          </Note>
        ) : (
          <Note role="alert" $tone="critical">
            Couldn&apos;t connect: {outcome.reason}
          </Note>
        ))}

      {status.connected ? (
        <Line>
          <CalendarCheck aria-hidden />
          <Grow>
            <Account>
              {status.account ?? "Google account"} <Badge tone="good">Connected</Badge>
            </Account>
            <Detail>
              Every {booking} the AI or your team books, moves or cancels is copied to its main calendar. Times
              you&apos;re busy there aren&apos;t offered to customers.
              {status.lastSyncedAt && ` Last copied ${timeAgo(status.lastSyncedAt, new Date())}.`}
            </Detail>
          </Grow>
          <Button size="sm" variant="ghost" disabled={calendar.pending} onClick={calendar.disconnect}>
            Disconnect
          </Button>
        </Line>
      ) : (
        <Line>
          <GrowText>
            Sign in with the Google account whose calendar your team uses. Staffly asks only to see and change
            events.
          </GrowText>
          <Button size="sm" variant="primary" disabled={calendar.pending} onClick={calendar.connect}>
            {calendar.pending ? "Opening Google…" : "Connect Google Calendar"}
          </Button>
        </Line>
      )}

      {status.connected && status.lastError && (
        <SyncError role="alert">
          <CircleAlert aria-hidden />
          <p>{status.lastError}</p>
          <Button size="sm" disabled={calendar.pending} onClick={calendar.connect}>
            Connect again
          </Button>
        </SyncError>
      )}
      {calendar.error && (
        <Small role="alert" $tone="critical">
          {calendar.error}
        </Small>
      )}
    </Stack>
  );
}
