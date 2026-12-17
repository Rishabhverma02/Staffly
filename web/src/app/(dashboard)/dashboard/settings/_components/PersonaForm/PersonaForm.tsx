"use client";

// How the AI assistant presents itself: name, gender, tone and emojis. Saved per business; the next AI
// reply already uses it.

import { useId } from "react";
import { Button, FieldLabel, FormInput, FormSelect } from "@/components/ui";
import type { Persona } from "@/lib/types";
import { samplePhrase } from "../settings.utils";
import { FormStack, SaveRow, Small } from "../shared.styled";
import { EmojiLabel, Fields, Sample } from "./PersonaForm.styled";
import { usePersonaForm } from "./usePersonaForm";

export function PersonaForm({ persona, business }: { persona: Persona; business: string }) {
  const { draft, set, submit, pending, canSave, saved, error } = usePersonaForm(persona);
  const id = useId();

  return (
    <FormStack onSubmit={submit} aria-label="AI assistant">
      <Fields>
        <FieldLabel htmlFor={`${id}-name`}>
          Name customers see
          <FormInput
            id={`${id}-name`}
            name="name"
            required
            maxLength={40}
            value={draft.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </FieldLabel>
        <FieldLabel htmlFor={`${id}-gender`}>
          Speaks as
          <FormSelect
            id={`${id}-gender`}
            name="gender"
            value={draft.gender}
            onChange={(e) => set("gender", e.target.value as Persona["gender"])}
          >
            <option value="female">A woman (“main check karti hoon”)</option>
            <option value="male">A man (“main check karta hoon”)</option>
          </FormSelect>
        </FieldLabel>
        <FieldLabel htmlFor={`${id}-tone`}>
          Tone
          <FormSelect
            id={`${id}-tone`}
            name="tone"
            value={draft.tone}
            onChange={(e) => set("tone", e.target.value as Persona["tone"])}
          >
            <option value="friendly">Friendly and easy-going</option>
            <option value="professional">Professional and crisp</option>
          </FormSelect>
        </FieldLabel>
        <EmojiLabel htmlFor={`${id}-emojis`}>
          <input
            id={`${id}-emojis`}
            name="emojis"
            type="checkbox"
            checked={draft.emojis}
            onChange={(e) => set("emojis", e.target.checked)}
          />
          Occasional emoji when the customer is casual
        </EmojiLabel>
      </Fields>

      <Sample>
        <span>Sounds like: </span>
        {samplePhrase(draft, business)}
      </Sample>

      <SaveRow>
        <Button type="submit" variant="primary" size="sm" disabled={!canSave}>
          {pending ? "Saving…" : "Save"}
        </Button>
        <Small role="status">{saved ? "Saved. The next AI reply uses it." : ""}</Small>
        {error && (
          <Small role="alert" $tone="critical">
            {error}
          </Small>
        )}
      </SaveRow>
      <Small>The assistant writes like a person, and never claims to be human if a customer sincerely asks.</Small>
    </FormStack>
  );
}
