"use client";

import { useEffect, useState } from "react";
import { loadAvailabilityAction } from "@/lib/actions";
import type { FreeSlot } from "@/lib/types";

/** The free times a visit can move to, loaded once when the form opens. `slots` is null while loading. */
export function useFreeSlots() {
  const [slots, setSlots] = useState<FreeSlot[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true; // ignore the answer if the form was closed meanwhile
    loadAvailabilityAction().then((outcome) => {
      if (!current) return;
      if (outcome.ok) setSlots(outcome.availability.slots);
      else setError(outcome.error);
    });
    return () => {
      current = false;
    };
  }, []);

  return { slots, error };
}
