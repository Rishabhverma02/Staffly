import { ArrowRight } from "lucide-react";
import { AgentBadge } from "@/components/domain-badges";
import { Badge, Card, CardHeader } from "@/components/ui";
import { ActivityMeta, SampleNote } from "./AgentActivity.styled";
import { sampleActivity } from "./content";
import { CardLink, Item, ItemBody, ItemIcon, ItemList, ItemText, Muted } from "./shared.styled";

/** The AI's most recent actions, linking to the full traces. */
export function AgentActivity() {
  return (
    <Card>
      <CardHeader
        title="Agent activity"
        description="What the AI did most recently"
        action={
          <CardLink href="/dashboard/traces">
            Traces <ArrowRight />
          </CardLink>
        }
      />
      <SampleNote>
        <Badge>Sample data</Badge>
      </SampleNote>
      <ItemList>
        {sampleActivity.map(({ agent, text, time, Icon }) => (
          <Item key={text}>
            <ItemIcon>
              <Icon aria-hidden />
            </ItemIcon>
            <ItemBody>
              <ItemText>{text}</ItemText>
              <ActivityMeta>
                <AgentBadge agent={agent} />
                <Muted>{time} ago</Muted>
              </ActivityMeta>
            </ItemBody>
          </Item>
        ))}
      </ItemList>
    </Card>
  );
}
