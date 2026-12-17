import { RunStatusBadge } from "@/components/domain-badges";
import { RowHead, RowLink, RowTitle } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import type { AgentRun } from "@/lib/types";
import { formatMs } from "@/lib/utils";
import { ListCard, RunInput, RunMeta, Runs } from "./TraceViewer.styled";

/** Recent runs, newest first. Each links to its trace (?t=…). */
export function RunList({ runs, selectedId, now }: { runs: AgentRun[]; selectedId: string | undefined; now: Date }) {
  return (
    <ListCard>
      <Runs aria-label="Agent runs">
        {runs.map((r) => (
          <li key={r.id}>
            <RowLink href={`/dashboard/traces?t=${r.id}`} aria-current={r.id === selectedId ? "true" : undefined}>
              <RowHead>
                <RowTitle as="p">{r.leadName ?? "Unknown lead"}</RowTitle>
                <RunStatusBadge status={r.status} />
              </RowHead>
              <RunInput>{r.input ?? "—"}</RunInput>
              <RunMeta className="tabular">
                {timeAgo(r.createdAt, now)} · {formatMs(r.totalMs)}
                {r.intent ? ` · ${r.intent}` : ""}
              </RunMeta>
            </RowLink>
          </li>
        ))}
      </Runs>
    </ListCard>
  );
}
