import { cn } from "@/lib/utils";

/** Placeholder block shown while data streams in. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-lg bg-subtle", className)} />;
}
