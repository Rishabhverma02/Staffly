"use client";

import { useState, useTransition } from "react";
import { setWhatsAppAction, type ActionResult } from "@/lib/actions";
import type { WhatsAppSettings } from "@/lib/types";

/** The phone number ID being typed, saving it, and disconnecting (saving it empty). */
export function useWhatsAppConnection(settings: WhatsAppSettings) {
  const [number, setNumber] = useState(settings.phoneNumberId ?? "");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const changed = number.trim() !== (settings.phoneNumberId ?? "");

  function save(value: string) {
    const form = new FormData();
    form.set("phoneNumberId", value);
    startTransition(async () => setResult(await setWhatsAppAction(null, form)));
  }

  return {
    number,
    setNumber,
    changed,
    pending,
    result,
    save: () => save(number),
    disconnect() {
      if (window.confirm("Disconnect WhatsApp? New messages won't reach the AI, and replies stay in the dashboard.")) {
        setNumber("");
        save("");
      }
    },
  };
}
