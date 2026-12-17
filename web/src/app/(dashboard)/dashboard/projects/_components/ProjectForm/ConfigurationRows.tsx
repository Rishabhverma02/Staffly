"use client";

import { Plus, X } from "lucide-react";
import { Button, FieldLabel, FormInput } from "@/components/ui";
import type { ConfigurationDraft } from "@/lib/projects";
import { AddRowButton, ConfigRow, Fieldset, Hint, Rows } from "./ProjectForm.styled";

/** One row per flat type: its size and its price range in lakh. */
export function ConfigurationRows({
  rows,
  onChange,
  onAdd,
  onRemove,
}: {
  rows: ConfigurationDraft[];
  onChange: (index: number, key: keyof ConfigurationDraft, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}) {
  return (
    <Fieldset>
      <legend>Configurations and prices</legend>
      <Hint>Prices in lakh: 45, or 1.2 Cr. Leave a price empty if it&apos;s on request.</Hint>
      <Rows>
        {rows.map((row, i) => (
          <ConfigRow key={i} role="group" aria-label={`Configuration ${i + 1}`}>
            <FieldLabel>
              Type
              <FormInput
                value={row.label}
                onChange={(e) => onChange(i, "label", e.target.value)}
                maxLength={50}
                placeholder="2 BHK"
              />
            </FieldLabel>
            <FieldLabel>
              Carpet sq ft
              <FormInput
                value={row.carpetSqft}
                onChange={(e) => onChange(i, "carpetSqft", e.target.value)}
                inputMode="numeric"
                placeholder="650"
              />
            </FieldLabel>
            <FieldLabel>
              From (lakh)
              <FormInput
                value={row.priceMinLakh}
                onChange={(e) => onChange(i, "priceMinLakh", e.target.value)}
                inputMode="decimal"
                placeholder="45"
              />
            </FieldLabel>
            <FieldLabel>
              To (lakh)
              <FormInput
                value={row.priceMaxLakh}
                onChange={(e) => onChange(i, "priceMaxLakh", e.target.value)}
                inputMode="decimal"
                placeholder="52"
              />
            </FieldLabel>
            <Button type="button" variant="ghost" aria-label={`Remove configuration ${i + 1}`} onClick={() => onRemove(i)}>
              <X aria-hidden />
            </Button>
          </ConfigRow>
        ))}
      </Rows>
      <AddRowButton type="button" variant="ghost" size="sm" onClick={onAdd}>
        <Plus aria-hidden /> Add a configuration
      </AddRowButton>
    </Fieldset>
  );
}
