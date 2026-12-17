// Visits booked with leads, and when they can be booked.
// Mirrors api/app/schemas (JSON fields are camelCase): keep the two in step.

export type BookingStatus = "confirmed" | "cancelled" | "done" | "no_show";

/** A visit with a lead, booked by the AI in a chat or by the team. */
export interface Booking {
  id: string;
  leadId: string;
  leadName: string | null;
  leadPhone: string | null;
  conversationId: string | null;
  projectId: string | null;
  projectName: string | null;
  startsAt: string; // ISO date-time
  endsAt: string;
  status: BookingStatus;
  bookedBy: "ai" | "team";
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingUpdate {
  slot?: string; // new start, local time: "2026-12-13 11:00"
  status?: BookingStatus;
  note?: string | null;
  notifyCustomer?: boolean; // the AI writes to the customer about a new time or a cancellation
}

export interface FreeSlot {
  slot: string; // "2026-12-13 11:00"
  label: string; // "Sat 13 Dec, 11:00 am"
}

export interface Availability {
  hours: string; // "every day, 10:00–19:00"
  slots: FreeSlot[];
}

/** When visits can be booked. */
export interface VisitHours {
  days: number[]; // 0 = Monday … 6 = Sunday
  start: string; // "10:00"
  end: string; // "19:00"
  slotMinutes: number;
  visitsPerSlot: number;
  noticeHours: number;
  daysAhead: number;
  timezone: string;
}
