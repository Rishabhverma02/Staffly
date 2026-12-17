"use client";

// The business's WhatsApp number: customers who message it chat with the AI, and every reply (the AI's,
// the team's, answers from Approvals) goes out on WhatsApp. Setup steps are in the Getting started guide.

import { CircleAlert, MessageCircle } from "lucide-react";
import { Badge, FormInput } from "@/components/ui";
import type { WhatsAppSettings } from "@/lib/types";
import { Stack } from "../shared.styled";
import { useWhatsAppConnection } from "./useWhatsAppConnection";
import {
  FormButton,
  IconNote,
  NumberField,
  NumberForm,
  Outcome,
  State,
  StateDetail,
  StateText,
  WebhookDetails,
} from "./WhatsAppConnection.styled";

export function WhatsAppConnection({ settings }: { settings: WhatsAppSettings }) {
  const wa = useWhatsAppConnection(settings);

  return (
    <Stack>
      <State $connected={settings.connected}>
        <MessageCircle aria-hidden />
        <StateText>
          {settings.connected ? (
            <p>
              <Badge tone="good">Connected</Badge>{" "}
              <StateDetail>
                Customers who message your number chat with the AI. Its replies, your team&apos;s messages and answers
                from Approvals go out on WhatsApp.
              </StateDetail>
            </p>
          ) : (
            <p>
              <Badge>Not connected</Badge> <StateDetail>Chats stay in the dashboard until WhatsApp is connected.</StateDetail>
            </p>
          )}
        </StateText>
      </State>

      {!settings.accessTokenSet && (
        <IconNote $tone="warning">
          <CircleAlert aria-hidden />
          <span>
            Add <code>WHATSAPP_ACCESS_TOKEN</code> from your Meta app to <code>api/.env</code> and restart the API.
          </span>
        </IconNote>
      )}
      {settings.connected && !settings.appSecretSet && (
        <IconNote $tone="warning">
          <CircleAlert aria-hidden />
          <span>
            Add <code>WHATSAPP_APP_SECRET</code> to <code>api/.env</code> so only Meta can send messages to your webhook
            (required before going live).
          </span>
        </IconNote>
      )}

      <NumberForm
        onSubmit={(event) => {
          event.preventDefault();
          wa.save();
        }}
      >
        <NumberField>
          <label htmlFor="wa-number">Phone number ID</label>
          <FormInput
            id="wa-number"
            value={wa.number}
            onChange={(e) => wa.setNumber(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            placeholder="e.g. 106540352242922"
          />
          <p>From Meta: WhatsApp → API Setup → Phone number ID (not the phone number).</p>
        </NumberField>
        <FormButton type="submit" variant="primary" size="sm" disabled={wa.pending || !wa.changed}>
          Save
        </FormButton>
        {settings.phoneNumberId && (
          <FormButton type="button" size="sm" variant="ghost" disabled={wa.pending} onClick={wa.disconnect}>
            Disconnect
          </FormButton>
        )}
      </NumberForm>

      <WebhookDetails>
        <dt>Webhook callback URL</dt>
        <dd>
          <code>https://&lt;your public API address&gt;{settings.webhookPath}</code>
        </dd>
        <dt>Verify token</dt>
        <dd>
          the value of <code>WHATSAPP_VERIFY_TOKEN</code> in <code>api/.env</code>
        </dd>
        <dt>Webhook fields</dt>
        <dd>
          <code>messages</code>
        </dd>
      </WebhookDetails>

      {wa.result && !wa.result.ok && (
        <Outcome role="alert" $failed>
          {wa.result.error}
        </Outcome>
      )}
      {wa.result?.ok && <Outcome role="status">Saved.</Outcome>}
    </Stack>
  );
}
