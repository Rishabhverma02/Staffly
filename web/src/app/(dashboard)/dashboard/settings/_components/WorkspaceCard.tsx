import { Card, CardHeader } from "@/components/ui";
import { workspaceRows } from "./content";
import { InfoRow } from "./InfoRow";
import { InfoList } from "./shared.styled";

/** The business and its plan. */
export function WorkspaceCard() {
  return (
    <Card>
      <CardHeader title="Workspace" />
      <InfoList>
        {workspaceRows.map((row) => (
          <InfoRow key={row.label} {...row} />
        ))}
      </InfoList>
    </Card>
  );
}
