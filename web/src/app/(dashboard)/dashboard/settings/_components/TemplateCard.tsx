import { Badge, Card, CardBody, CardHeader } from "@/components/ui";
import { activeTemplate } from "@/lib/template";
import { Hint, Label, Template } from "./InfoCards.styled";

/** The industry template in use, and the ones coming. */
export function TemplateCard() {
  return (
    <Card>
      <CardHeader
        title="Industry template"
        description="Sets qualification questions, pipeline stages and follow-up sequences."
      />
      <CardBody>
        <Template $active>
          <div>
            <Label>{activeTemplate.name}</Label>
            <Hint>Asks: {activeTemplate.qualificationFields.map((f) => f.label.toLowerCase()).join(", ")}</Hint>
          </div>
          <Badge tone="accent">Active</Badge>
        </Template>
        <Template>
          <div>
            <Label>Coaching &amp; admissions</Label>
            <Hint>Course, exam, batch timing, parent or student</Hint>
          </div>
          <Badge>Coming soon</Badge>
        </Template>
      </CardBody>
    </Card>
  );
}
