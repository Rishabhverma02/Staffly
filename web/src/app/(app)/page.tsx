import { AlertTriangle, ArrowRight, CalendarCheck, MessageSquareReply, ShieldCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { FunnelBars } from "@/components/charts/funnel-bars";
import { LineChart } from "@/components/charts/line-chart";
import { StatTile } from "@/components/charts/stat-tile";
import { AgentBadge } from "@/components/domain-badges";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { approvals, conversations, funnel, kpis, leadById, leadsPerDay } from "@/lib/mock-data";
import type { AgentName } from "@/lib/types";

const activity: { agent: AgentName; text: string; time: string; Icon: typeof UserPlus }[] = [
  { agent: "scheduler", text: "Booked a site visit for Rohan Mehta, Sat 11 AM", time: "4m", Icon: CalendarCheck },
  { agent: "sales", text: "Asked for approval of a ₹5L discount for Priya Nair", time: "12m", Icon: ShieldCheck },
  { agent: "sales", text: "Qualified Imran Shaikh: ₹60L, 2 BHK, investment", time: "38m", Icon: UserPlus },
  { agent: "support", text: "Answered a Kharadi pricing question with 1 citation", time: "1h", Icon: MessageSquareReply },
];

export default function OverviewPage() {
  const pending = approvals.filter((a) => a.status === "pending");
  const needsHuman = conversations.filter((c) => c.status === "needs_human");

  return (
    <>
      <PageHeader title="Overview" description="How Staffly is handling your leads. Last updated just now." />

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <StatTile key={k.label} label={k.label} value={k.value} delta={k.delta} />
        ))}
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="New leads per day" description="Last 14 days, all channels" />
          <CardBody>
            <LineChart data={leadsPerDay} unit="leads" label="New leads per day over the last 14 days" />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Lead funnel" description="Last 30 days, by furthest stage reached" />
          <CardBody>
            <FunnelBars data={funnel} />
            <p className="mt-4 text-xs text-muted">
              <span className="tabular font-medium text-fg">23%</span> of leads reach a site visit. This is the main
              number to improve.
            </p>
          </CardBody>
        </Card>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Needs your attention"
            description={`${pending.length} ${pending.length === 1 ? "approval" : "approvals"} · ${needsHuman.length} ${needsHuman.length === 1 ? "chat" : "chats"} waiting for a person`}
            action={
              <Link href="/approvals" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">
                All approvals <ArrowRight className="size-3" />
              </Link>
            }
          />
          <ul className="divide-y divide-border px-5 py-2">
            {pending.map((a) => (
              <li key={a.id} className="flex items-start gap-3 py-3">
                <AlertTriangle
                  className={a.risk === "high" ? "mt-0.5 size-4 text-critical" : "mt-0.5 size-4 text-warning"}
                  aria-label={`${a.risk} risk`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{a.summary}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {leadById(a.leadId)?.name} · {a.time}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader
            title="Agent activity"
            description="What the AI did most recently"
            action={
              <Link href="/traces" className="inline-flex items-center gap-1 text-xs text-accent hover:underline">
                Traces <ArrowRight className="size-3" />
              </Link>
            }
          />
          <ul className="divide-y divide-border px-5 py-2">
            {activity.map((a) => (
              <li key={a.text} className="flex items-start gap-3 py-3">
                <a.Icon className="mt-0.5 size-4 text-muted" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{a.text}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <AgentBadge agent={a.agent} />
                    <span className="text-xs text-muted">{a.time} ago</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </>
  );
}
