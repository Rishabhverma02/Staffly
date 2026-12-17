"use client";

import type { ReactNode } from "react";
import type { ActionResult, UploadResult } from "@/lib/actions";
import { Outcome } from "./shared.styled";

/** What happened after a form was sent: `done` on success, the API's error otherwise. */
export function Feedback({ result, done }: { result: ActionResult | UploadResult | null; done: ReactNode }) {
  if (!result) return null;
  return result.ok ? (
    <Outcome role="status">{done}</Outcome>
  ) : (
    <Outcome role="alert" $failed>
      {result.error}
    </Outcome>
  );
}
