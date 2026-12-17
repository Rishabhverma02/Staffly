import { Archive, Bot, Hand, RotateCcw } from "lucide-react";
import type { ConversationStatus, DeliveryStatus } from "@/lib/types";

/** What a WhatsApp message's delivery status says under it. Failures get their own line instead. */
export const deliveryLabel: Record<Exclude<DeliveryStatus, "failed">, string> = {
  pending: "Sending…",
  sent: "Sent ✓",
  delivered: "Delivered ✓✓",
  read: "Read ✓✓",
};

export type StatusAction = { label: string; to: ConversationStatus; Icon: typeof Hand };

/** The buttons that make sense for each status: take over from the AI, hand back, close, reopen. */
export function actionsFor(status: ConversationStatus): StatusAction[] {
  switch (status) {
    case "ai_handling":
    case "needs_human":
      return [
        { label: "Take over", to: "human_handling", Icon: Hand },
        { label: "Close", to: "closed", Icon: Archive },
      ];
    case "human_handling":
      return [
        { label: "Hand back to AI", to: "ai_handling", Icon: Bot },
        { label: "Close", to: "closed", Icon: Archive },
      ];
    case "closed":
      return [{ label: "Reopen", to: "ai_handling", Icon: RotateCcw }];
  }
}

/** How many lines the reply box shows: grows with the text, from 1 up to 6. */
export function replyRows(text: string) {
  return Math.min(6, Math.max(1, text.split("\n").length, Math.ceil(text.length / 90)));
}
