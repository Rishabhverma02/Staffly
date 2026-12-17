import { ApiError } from "@/lib/api-client";

/** What to do about an API failure, in a developer's terms (until login, only developers see this). */
export function apiErrorHint(error: ApiError): string | null {
  if (error.status === 0) return "Start the backend: in the api folder run  uv run uvicorn app.main:app --reload";
  if (error.status === 401) {
    return "Run  uv run python -m scripts.seed  in the api folder, and check STAFFLY_DEV_TENANT_ID in web/.env.local";
  }
  return null;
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
