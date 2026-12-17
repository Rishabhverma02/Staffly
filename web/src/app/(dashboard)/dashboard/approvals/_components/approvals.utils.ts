import {
  CircleHelp,
  IndianRupee,
  MessageSquareWarning,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import type { Tone } from "@/components/ui";
import type { Approval, ApprovalDecision, ApprovalKind } from "@/lib/types";

/** What each kind of question is called, its icon, and an example answer for the answer box. */
export const kindMeta: Record<ApprovalKind, { label: string; Icon: typeof ShieldCheck; example: string }> = {
  discount: { label: "Discount", Icon: IndianRupee, example: "We're giving 10% off to the first 10 buyers" },
  payment: { label: "Price or payment", Icon: IndianRupee, example: "Yes, a 20:80 payment plan is available" },
  commitment: { label: "Promise", Icon: ScrollText, example: "Possession is planned for March 2027" },
  complaint: { label: "Complaint", Icon: MessageSquareWarning, example: "Sorry about that, we'll fix it today" },
  question: { label: "Question", Icon: CircleHelp, example: "Yes, pets are allowed in the society" },
  every_reply: { label: "Reply check", Icon: ShieldCheck, example: "" }, // older history only
};

export const riskTone: Record<Approval["risk"], Tone> = { low: "neutral", medium: "warning", high: "critical" };

export const decisionMeta: Record<ApprovalDecision, { label: string; tone: Tone }> = {
  answered: { label: "Answered", tone: "good" },
  taken_over: { label: "Taken over", tone: "warning" },
  dismissed: { label: "No answer needed", tone: "neutral" },
  // From the first version, when Approvals held AI replies before sending them
  sent: { label: "Sent", tone: "good" },
  edited: { label: "Edited & sent", tone: "good" },
  rewrite: { label: "Sent back to the AI", tone: "accent" },
  superseded: { label: "Replaced", tone: "neutral" },
};

/** Who wrote a message in the chat excerpt, for screen readers. */
export const speaker = { customer: "Customer", agent: "AI", human: "Team" } as const;

/** The chat a question belongs to: test chats live in Test chat, real ones in the inbox. */
export function chatHref(a: Pick<Approval, "isTest" | "conversationId">): string {
  return a.isTest ? `/dashboard/test-chat?c=${a.conversationId}` : `/dashboard/inbox?c=${a.conversationId}`;
}
