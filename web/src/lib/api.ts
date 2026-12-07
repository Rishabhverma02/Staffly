import "server-only";

import { createApiClient } from "./api-client";

// The API client the app uses. Server-only: the business ID and API address stay on the server,
// and the browser only ever talks to Next.js (pages and Server Actions).
export const api = createApiClient({
  baseUrl: process.env.STAFFLY_API_URL ?? "http://localhost:8000",
  // Development stand-in for the signed-in user's business; replaced by a session in Phase 3.
  tenantId: process.env.STAFFLY_DEV_TENANT_ID ?? "",
});
