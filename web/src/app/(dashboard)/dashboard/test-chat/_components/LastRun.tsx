import { Activity } from "lucide-react";
import { RunStatusBadge } from "@/components/domain-badges";
import { Badge, ErrorText } from "@/components/ui";
import type { AgentRun } from "@/lib/types";
import { formatMs } from "@/lib/utils";
import {
  Hint,
  PanelHead,
  PanelTitle,
  Run,
  RunNumbers,
  StepDetail,
  StepHead,
  Steps,
  StepTime,
  TraceLink,
} from "./SidePanel.styled";

/** What the AI did for the last message: a short version of its trace. */
export function LastRun({ run }: { run: AgentRun | null }) {
  if (!run) {
    return (
      <Hint>
        After you send a message, the steps the AI took show here: safety check, routing, the knowledge base search,
        project matching and the agent that replied.
      </Hint>
    );
  }
  return (
    <Run>
      <PanelHead>
        <PanelTitle>Last message</PanelTitle>
        <RunStatusBadge status={run.status} />
      </PanelHead>
      <RunNumbers>
        <div>
          <dt>Intent</dt>
          <dd>{run.intent ?? "—"}</dd>
        </div>
        <div>
          <dt>Agent</dt>
          <dd>{run.agent ?? "—"}</dd>
        </div>
        <div>
          <dt>Latency</dt>
          <dd className="tabular">{formatMs(run.totalMs)}</dd>
        </div>
        <div>
          <dt>Steps</dt>
          <dd className="tabular">{run.steps.length}</dd>
        </div>
      </RunNumbers>
      <Steps aria-label="Steps">
        {run.steps.map((s, i) => (
          <li key={`${s.name}-${i}`}>
            <StepHead>
              <code>{s.name}</code>
              {s.status === "blocked" && <Badge tone="warning">Blocked</Badge>}
              <StepTime className="tabular">{formatMs(s.durationMs)}</StepTime>
            </StepHead>
            <StepDetail>{s.detail}</StepDetail>
          </li>
        ))}
      </Steps>
      {run.error && <ErrorText>{run.error}</ErrorText>}
      <TraceLink href={`/dashboard/traces?t=${run.id}`}>
        <Activity aria-hidden /> Open the full trace
      </TraceLink>
    </Run>
  );
}
