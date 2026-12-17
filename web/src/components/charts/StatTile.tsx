"use client";

import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Change, DeltaRow, Label, Muted, Note, Tile, Value } from "./StatTile.styled";
import type { Delta } from "./StatTile.types";

/** A key number: label, value, and an optional change and note under it. */
export function StatTile({ label, value, delta, note }: { label: string; value: string; delta?: Delta; note?: string }) {
  return (
    <Tile>
      <Label>{label}</Label>
      <Value>{value}</Value>
      {delta && (
        <DeltaRow>
          <Change $good={delta.good}>
            {delta.direction === "up" ? <ArrowUpRight aria-hidden /> : <ArrowDownRight aria-hidden />}
            {delta.text}
          </Change>
          <Muted>{delta.label}</Muted>
        </DeltaRow>
      )}
      {note && <Note>{note}</Note>}
    </Tile>
  );
}
