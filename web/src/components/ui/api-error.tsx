import { CircleAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ApiError } from "@/lib/api-client";

/** What to do about an API failure, in a developer's terms (until login, only developers see this). */
export function apiErrorHint(error: ApiError): string | null {
  if (error.status === 0) return "Start the backend: in the api folder run  uv run uvicorn app.main:app --reload";
  if (error.status === 401) {
    return "Run  uv run python -m scripts.seed  in the api folder, and check STAFFLY_DEV_TENANT_ID in web/.env.local";
  }
  return null;
}

/** Shown in place of a section whose data could not be loaded. The rest of the page still works. */
export function ApiErrorNotice({ error, what }: { error: ApiError; what: string }) {
  const hint = apiErrorHint(error);
  return (
    <Card role="alert" className="flex items-start gap-3 p-5">
      <CircleAlert className="mt-0.5 size-4 shrink-0 text-critical" aria-hidden />
      <div className="text-sm">
        <p className="font-medium">Couldn&apos;t load {what}</p>
        <p className="mt-1 text-muted">{error.message}</p>
        {hint && <p className="mt-2 font-mono text-xs text-muted">{hint}</p>}
      </div>
    </Card>
  );
}

/** Await API calls; on an ApiError return it instead of throwing, so the page can show a notice. */
export async function loadOrError<T>(load: () => Promise<T>): Promise<T | ApiError> {
  try {
    return await load();
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
}
