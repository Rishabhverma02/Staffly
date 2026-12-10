"use client";

// The business's WhatsApp number: customers who message it chat with the AI, and every reply (the AI's,
// the team's, answers from Approvals) goes out on WhatsApp. Setup steps are in the Getting started guide.

import { CircleAlert, MessageCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { setWhatsAppAction, type ActionResult } from "@/lib/actions";
import type { WhatsAppSettings } from "@/lib/types";

export function WhatsAppConnection({ settings }: { settings: WhatsAppSettings }) {
  const [number, setNumber] = useState(settings.phoneNumberId ?? "");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const changed = number.trim() !== (settings.phoneNumberId ?? "");

  function save(value: string) {
    const form = new FormData();
    form.set("phoneNumberId", value);
    startTransition(async () => setResult(await setWhatsAppAction(null, form)));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <MessageCircle className={settings.connected ? "mt-0.5 size-5 text-good-text" : "mt-0.5 size-5 text-muted"} aria-hidden />
        <div className="min-w-0 flex-1 text-sm">
          {settings.connected ? (
            <p>
              <Badge tone="good">Connected</Badge>{" "}
              <span className="text-muted">
                Customers who message your number chat with the AI. Its replies, your team&apos;s messages and answers
                from Approvals go out on WhatsApp.
              </span>
            </p>
          ) : (
            <p>
              <Badge>Not connected</Badge>{" "}
              <span className="text-muted">Chats stay in the dashboard until WhatsApp is connected.</span>
            </p>
          )}
        </div>
      </div>

      {!settings.accessTokenSet && (
        <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-text">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Add <code>WHATSAPP_ACCESS_TOKEN</code> from your Meta app to <code>api/.env</code> and restart the API.
          </span>
        </p>
      )}
      {settings.connected && !settings.appSecretSet && (
        <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-text">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            Add <code>WHATSAPP_APP_SECRET</code> to <code>api/.env</code> so only Meta can send messages to your webhook
            (required before going live).
          </span>
        </p>
      )}

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          save(number);
        }}
      >
        <div className="min-w-56 flex-1">
          <label htmlFor="wa-number" className="block text-xs font-medium text-muted">
            Phone number ID
          </label>
          <input
            id="wa-number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            placeholder="e.g. 106540352242922"
            className="mt-1 h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none placeholder:text-muted focus:border-accent"
          />
          <p className="mt-1 text-xs text-muted">From Meta: WhatsApp → API Setup → Phone number ID (not the phone number).</p>
        </div>
        <Button type="submit" variant="primary" size="sm" disabled={pending || !changed} className="mb-5">
          Save
        </Button>
        {settings.phoneNumberId && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={pending}
            className="mb-5"
            onClick={() => {
              if (window.confirm("Disconnect WhatsApp? New messages won't reach the AI, and replies stay in the dashboard.")) {
                setNumber("");
                save("");
              }
            }}
          >
            Disconnect
          </Button>
        )}
      </form>

      <dl className="grid gap-1 rounded-lg bg-bg px-3 py-2 text-xs sm:grid-cols-[auto_1fr] sm:gap-x-4">
        <dt className="text-muted">Webhook callback URL</dt>
        <dd>
          <code>https://&lt;your public API address&gt;{settings.webhookPath}</code>
        </dd>
        <dt className="text-muted">Verify token</dt>
        <dd>
          the value of <code>WHATSAPP_VERIFY_TOKEN</code> in <code>api/.env</code>
        </dd>
        <dt className="text-muted">Webhook fields</dt>
        <dd>
          <code>messages</code>
        </dd>
      </dl>

      {result && !result.ok && (
        <p role="alert" className="text-sm text-critical-text">
          {result.error}
        </p>
      )}
      {result?.ok && (
        <p role="status" className="text-sm text-good-text">
          Saved.
        </p>
      )}
    </div>
  );
}
