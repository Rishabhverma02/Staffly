import { connection } from "next/server";
import { api } from "@/lib/api";

/** How many customer questions wait in Approvals, next to the nav item. Nothing when none (or the API is down). */
export async function PendingBadge() {
  await connection();
  let pending = 0;
  try {
    pending = (await api.approvalCount()).pending;
  } catch {
    return null; // the page itself shows the API error
  }
  if (!pending) return null;
  return (
    <span
      className="tabular rounded-full bg-accent px-1.5 text-[11px] font-medium text-accent-fg"
      aria-label={`${pending} waiting`}
    >
      {pending}
    </span>
  );
}
