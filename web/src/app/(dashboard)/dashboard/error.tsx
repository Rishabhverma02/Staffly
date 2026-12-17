"use client"; // Error boundaries must be Client Components

import { CircleAlert, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui";
import { ErrorCard } from "./error.styled";

// Last resort for unexpected errors. API failures are caught closer to the data (ApiErrorNotice),
// so they keep the rest of the page usable and explain what to do.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;
  return (
    <ErrorCard role="alert">
      <CircleAlert aria-hidden />
      <h1>Something went wrong</h1>
      <p>
        This page hit an unexpected error. Try again, and if it keeps happening, check the server logs
        {digest ? ` for error ${digest}` : ""}.
      </p>
      <Button onClick={() => retry()}>
        <RotateCw /> Try again
      </Button>
    </ErrorCard>
  );
}
