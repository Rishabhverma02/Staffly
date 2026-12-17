/** What happened when Google sent the owner back (from the page address). */
export type ConnectOutcome = { ok: true; copied: number } | { ok: false; reason: string };
