"use client"; // Error boundaries must be Client Components

import { CircleAlert, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

// Last resort for unexpected errors. API failures are caught closer to the data (ApiErrorNotice),
// so they keep the rest of the page usable and explain what to do.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;
  return (
    <Card role="alert" className="mx-auto mt-12 max-w-md p-6 text-center">
      <CircleAlert className="mx-auto size-6 text-critical" aria-hidden />
      <h1 className="mt-3 font-semibold">Something went wrong</h1>
      <p className="mt-1 text-sm text-muted">
        This page hit an unexpected error. Try again, and if it keeps happening, check the server logs
        {digest ? ` for error ${digest}` : ""}.
      </p>
      <Button className="mt-4" onClick={() => retry()}>
        <RotateCw className="size-3.5" /> Try again
      </Button>
    </Card>
  );
}
