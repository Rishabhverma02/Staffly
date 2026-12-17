import { Card, CardHeader } from "@/components/ui";
import { guardrails } from "./content";
import { InfoRow } from "./InfoRow";
import { InfoList } from "./shared.styled";

/** Limits the AI cannot cross on its own. */
export function GuardrailsCard() {
  return (
    <Card>
      <CardHeader title="Guardrails" description="Limits the AI cannot cross on its own." />
      <InfoList>
        {guardrails.map((g) => (
          <InfoRow key={g.label} {...g} />
        ))}
      </InfoList>
    </Card>
  );
}
