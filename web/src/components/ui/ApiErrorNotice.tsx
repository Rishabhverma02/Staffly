// A server component: pages pass it the ApiError itself, which can't be sent to the browser.
// It only arranges styled pieces, so it needs no "use client".
import { CircleAlert } from "lucide-react";
import type { ApiError } from "@/lib/api-client";
import { apiErrorHint } from "@/lib/apiErrors";
import { NoticeCard, NoticeHint, NoticeMessage, NoticeTitle } from "./ApiErrorNotice.styled";

/** Shown in place of a section whose data could not be loaded. The rest of the page still works. */
export function ApiErrorNotice({ error, what }: { error: ApiError; what: string }) {
  const hint = apiErrorHint(error);
  return (
    <NoticeCard role="alert">
      <CircleAlert aria-hidden />
      <div>
        <NoticeTitle>Couldn&apos;t load {what}</NoticeTitle>
        <NoticeMessage>{error.message}</NoticeMessage>
        {hint && <NoticeHint>{hint}</NoticeHint>}
      </div>
    </NoticeCard>
  );
}
