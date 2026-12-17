// The business, its AI assistant and its connections.
// Mirrors api/app/schemas (JSON fields are camelCase): keep the two in step.

export type PersonaGender = "female" | "male";
export type PersonaTone = "friendly" | "professional";

/** How the AI assistant presents itself to customers. */
export interface Persona {
  name: string;
  gender: PersonaGender; // Hindi verbs agree with it: "karti hoon" / "karta hoon"
  tone: PersonaTone;
  emojis: boolean;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  templateId: string;
  monthlyAiCapInr: number;
  persona: Persona;
}

/** The business's WhatsApp connection, and what's still missing. */
export interface WhatsAppSettings {
  /** From Meta: WhatsApp → API Setup → Phone number ID. */
  phoneNumberId: string | null;
  /** WHATSAPP_ACCESS_TOKEN is in api/.env. */
  accessTokenSet: boolean;
  /** WHATSAPP_APP_SECRET is in api/.env: webhook calls are checked to come from Meta. */
  appSecretSet: boolean;
  /** Messages can come in and go out. */
  connected: boolean;
  webhookPath: string;
}

/** The business's Google Calendar connection. */
export interface CalendarStatus {
  configured: boolean; // the server has a Google OAuth client
  connected: boolean;
  account: string | null; // the Google account's email
  calendarId: string | null;
  lastError: string | null; // the latest problem copying visits or reading busy times
  lastSyncedAt: string | null;
}
