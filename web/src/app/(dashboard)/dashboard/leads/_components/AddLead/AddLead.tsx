"use client";

import { Plus } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui";
import { Anchor, Panel } from "./AddLead.styled";
import { AddLeadForm } from "./AddLeadForm";
import { useAddLead } from "./useAddLead";

/** "Add lead" button that opens the form in a panel below it. Escape closes it. */
export function AddLead() {
  const { open, close, toggle, result, pending, submit } = useAddLead();
  const id = useId();

  return (
    <Anchor>
      <Button size="sm" variant="primary" aria-expanded={open} aria-controls={open ? `${id}-panel` : undefined} onClick={toggle}>
        <Plus /> Add lead
      </Button>
      {open && (
        <Panel id={`${id}-panel`} onKeyDown={(e) => e.key === "Escape" && close()}>
          <AddLeadForm id={id} pending={pending} result={result} onSubmit={submit} onClose={close} />
        </Panel>
      )}
    </Anchor>
  );
}
