import { CircleAlert } from "lucide-react";
import { RunStatusBadge } from "@/components/domain-badges";
import { Badge, Card } from "@/components/ui";
import type { AgentRun } from "@/types";
import { formatMs, formatRupees } from "@/lib/format";
import {
  Bar,
  Duration,
  Exchange,
  Figure,
  RunError,
  Said,
  Step,
  StepDetail,
  StepIcon,
  StepInfo,
  StepName,
  Steps,
  Summary,
  Timing,
  Track,
} from "./RunDetail.styled";
import { stepBars, stepMeta } from "./traces.utils";

/** One run: what came in, what went out, and every step on a timeline with its time and cost. */
export function RunDetail({ run }: { run: AgentRun }) {
  const bars = stepBars(run);
  return (
    <Card>
      <Summary>
        <RunStatusBadge status={run.status} />
        <Figure>
          Intent <span>{run.intent ?? "—"}</span>
        </Figure>
        <Figure>
          Agent <span>{run.agent ?? "—"}</span>
        </Figure>
        <Figure>
          Latency <span className="tabular">{formatMs(run.totalMs)}</span>
        </Figure>
        <Figure>
          Cost <span className="tabular">{formatRupees(run.costInr)}</span>
        </Figure>
      </Summary>

      <Exchange>
        <div>
          <dt>Customer said</dt>
          <Said>{run.input ?? "—"}</Said>
        </div>
        <div>
          <dt>AI replied</dt>
          <Said $missing={!run.output}>
            {run.output ?? (run.status === "skipped" ? "Nothing: a person has this chat" : "No reply")}
          </Said>
        </div>
      </Exchange>

      {run.error && (
        <RunError role="alert">
          <CircleAlert aria-hidden /> {run.error}
        </RunError>
      )}

      <Steps aria-label="Steps">
        {run.steps.map((s, i) => {
          const blocked = s.status === "blocked";
          const { label, Icon } = stepMeta(s);
          return (
            <Step key={`${s.name}-${i}`}>
              <StepInfo>
                <StepIcon $blocked={blocked} role="img" aria-label={label}>
                  <Icon aria-hidden />
                </StepIcon>
                <div>
                  <StepName>
                    <code>{s.name}</code>
                    {blocked && <Badge tone="warning">Blocked</Badge>}
                  </StepName>
                  <StepDetail title={s.detail}>{s.detail}</StepDetail>
                </div>
              </StepInfo>
              <Timing>
                <Track aria-hidden>
                  <Bar $left={bars[i].left} $width={bars[i].width} />
                </Track>
                <Duration $width={56} className="tabular">
                  {formatMs(s.durationMs)}
                </Duration>
                <Duration $width={48} $muted className="tabular">
                  {s.costInr ? formatRupees(s.costInr) : ""}
                </Duration>
              </Timing>
            </Step>
          );
        })}
      </Steps>
    </Card>
  );
}
