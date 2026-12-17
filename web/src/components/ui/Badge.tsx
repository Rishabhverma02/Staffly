"use client";

import type { HTMLAttributes } from "react";
import { BadgeBox, type Tone } from "./Badge.styled";

export type { Tone };

/** A small status label. Always text (and often an icon), never colour alone. */
export function Badge({ tone = "neutral", ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <BadgeBox $tone={tone} {...props} />;
}
