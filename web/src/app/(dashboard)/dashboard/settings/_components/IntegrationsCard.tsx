import { CircleCheck } from "lucide-react";
import { Badge, Button, Card, CardHeader } from "@/components/ui";
import { integrations } from "./content";
import { Label, Tool, ToolDetail, ToolText } from "./InfoCards.styled";
import { InfoList } from "./shared.styled";

/** The tools the AI can read from and act on. */
export function IntegrationsCard() {
  return (
    <Card>
      <CardHeader title="Channels & tools" description="What the AI can read from and act on." />
      <InfoList as="ul">
        {integrations.map(({ name, detail, Icon, connected }) => (
          <Tool key={name}>
            <Icon aria-hidden />
            <ToolText>
              <Label>{name}</Label>
              <ToolDetail>{detail}</ToolDetail>
            </ToolText>
            {connected ? (
              <Badge tone="good">
                <CircleCheck aria-hidden /> Connected
              </Badge>
            ) : (
              <Button size="sm">Connect</Button>
            )}
          </Tool>
        ))}
      </InfoList>
    </Card>
  );
}
