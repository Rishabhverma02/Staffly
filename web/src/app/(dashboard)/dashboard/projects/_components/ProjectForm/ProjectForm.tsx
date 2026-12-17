"use client";

// Adding or changing a project. Prices are typed in lakh, as owners quote them.

import { useId } from "react";
import { Button, ErrorText, FieldLabel, FormInput, FormSelect, FormTextArea } from "@/components/ui";
import { PROJECT_STATUSES, type ProjectDraft } from "@/lib/projects";
import type { ProjectStatus } from "@/lib/types";
import { ConfigurationRows } from "./ConfigurationRows";
import { Footer, Form, Halves, Pair } from "./ProjectForm.styled";
import { useProjectForm } from "./useProjectForm";

export function ProjectForm({
  projectId,
  initial,
  onDone,
}: {
  projectId: string | null; // null: a new project
  initial: ProjectDraft;
  onDone: () => void;
}) {
  const { draft, set, setRow, addRow, removeRow, submit, error, pending } = useProjectForm(projectId, initial, onDone);
  const id = useId();

  return (
    <Form onSubmit={submit} aria-label={projectId ? `Edit ${initial.name}` : "Add a project"}>
      <Pair>
        <FieldLabel htmlFor={`${id}-name`}>
          Project name
          <FormInput
            id={`${id}-name`}
            value={draft.name}
            onChange={(e) => set("name", e.target.value)}
            required
            maxLength={200}
            placeholder="Green Meadows"
          />
        </FieldLabel>
        <FieldLabel htmlFor={`${id}-city`}>
          City
          <FormInput
            id={`${id}-city`}
            value={draft.city}
            onChange={(e) => set("city", e.target.value)}
            required
            maxLength={100}
            placeholder="Pune"
          />
        </FieldLabel>
        <FieldLabel htmlFor={`${id}-locality`}>
          Area
          <FormInput
            id={`${id}-locality`}
            value={draft.locality}
            onChange={(e) => set("locality", e.target.value)}
            maxLength={200}
            placeholder="Baner"
          />
        </FieldLabel>
        <Halves>
          <FieldLabel htmlFor={`${id}-status`}>
            Status
            <FormSelect
              id={`${id}-status`}
              value={draft.status}
              onChange={(e) => set("status", e.target.value as ProjectStatus)}
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </FormSelect>
          </FieldLabel>
          <FieldLabel htmlFor={`${id}-possession`}>
            Possession
            <FormInput
              id={`${id}-possession`}
              value={draft.possession}
              onChange={(e) => set("possession", e.target.value)}
              maxLength={200}
              placeholder="Dec 2027"
            />
          </FieldLabel>
        </Halves>
      </Pair>

      <ConfigurationRows rows={draft.configurations} onChange={setRow} onAdd={addRow} onRemove={removeRow} />

      <Pair>
        <FieldLabel htmlFor={`${id}-highlights`}>
          Why buyers like it (one per line)
          <FormTextArea
            id={`${id}-highlights`}
            value={draft.highlights}
            onChange={(e) => set("highlights", e.target.value)}
            rows={4}
            placeholder={"5 min from Hinjewadi IT park\nClubhouse and pool\nRERA registered"}
          />
        </FieldLabel>
        <FieldLabel htmlFor={`${id}-investment`}>
          For investors (one per line)
          <FormTextArea
            id={`${id}-investment`}
            value={draft.investmentPoints}
            onChange={(e) => set("investmentPoints", e.target.value)}
            rows={4}
            placeholder={"Rent around ₹22,000 a month\nMetro line opening 2027"}
          />
        </FieldLabel>
      </Pair>

      <Footer>
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Saving…" : projectId ? "Save" : "Add project"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone} disabled={pending}>
          Cancel
        </Button>
        {error && <ErrorText $small>{error}</ErrorText>}
      </Footer>
    </Form>
  );
}
