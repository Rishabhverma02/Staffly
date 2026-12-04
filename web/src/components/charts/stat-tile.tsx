import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface Delta {
  text: string; // already formatted, e.g. "+6 pts"
  direction: "up" | "down";
  good: boolean; // whether this movement is good for the business
  label: string; // e.g. "vs last month"
}

/** Stat tile: label · value · optional delta. Delta always has an arrow so colour is never the only cue. */
export function StatTile({ label, value, delta, note }: { label: string; value: string; delta?: Delta; note?: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold tracking-tight">{value}</p>
      {delta && (
        <p className="mt-1 flex flex-wrap items-center gap-1 text-xs">
          <span className={cn("inline-flex items-center font-medium", delta.good ? "text-good-text" : "text-critical-text")}>
            {delta.direction === "up" ? (
              <ArrowUpRight className="size-3.5" aria-hidden />
            ) : (
              <ArrowDownRight className="size-3.5" aria-hidden />
            )}
            {delta.text}
          </span>
          <span className="text-muted">{delta.label}</span>
        </p>
      )}
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </Card>
  );
}
