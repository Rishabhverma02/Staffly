import { Hint, Label, Row, Value } from "./InfoCards.styled";

/** A setting shown as name and value, with an optional hint under the name. */
export function InfoRow({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Row>
      <div>
        <Label>{label}</Label>
        {hint && <Hint>{hint}</Hint>}
      </div>
      <Value className="tabular">{value}</Value>
    </Row>
  );
}
