// Agent runs and their steps. Server-rendered: the selected run is in the URL (?t=…), so a trace
// can be linked from the inbox and the test chat.

import type { AgentRun } from "@/lib/types";
import { RunDetail } from "./RunDetail";
import { RunList } from "./RunList";
import { InlineLink, Layout, NoticeCard } from "./TraceViewer.styled";

export function TraceViewer({ runs, selected, now }: { runs: AgentRun[]; selected: AgentRun | null; now: string }) {
  if (runs.length === 0 && !selected) {
    return (
      <NoticeCard>
        No agent runs yet. Send a message in the <InlineLink href="/dashboard/test-chat">test chat</InlineLink> to see
        one.
      </NoticeCard>
    );
  }
  return (
    <Layout>
      <RunList runs={runs} selectedId={selected?.id} now={new Date(now)} />
      {selected ? <RunDetail run={selected} /> : <NoticeCard>Select a run</NoticeCard>}
    </Layout>
  );
}
