import { CalendarCheck, MessageSquareReply, ShieldCheck, UserPlus } from "lucide-react";
import type { AgentName } from "@/lib/types";

/** What the AI did most recently. Sample data until the agents' actions are recorded (CP4). */
export const sampleActivity: { agent: AgentName; text: string; time: string; Icon: typeof UserPlus }[] = [
  { agent: "scheduler", text: "Booked a site visit for Rohan Mehta, Sat 11 AM", time: "4m", Icon: CalendarCheck },
  { agent: "sales", text: "Asked for approval of a ₹5L discount for Priya Nair", time: "12m", Icon: ShieldCheck },
  { agent: "sales", text: "Qualified Imran Shaikh: ₹60L, 2 BHK, investment", time: "38m", Icon: UserPlus },
  { agent: "support", text: "Answered a Kharadi pricing question with 1 citation", time: "1h", Icon: MessageSquareReply },
];
