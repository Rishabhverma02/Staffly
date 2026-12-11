import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  MessageSquareReply,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AgentBadge } from "@/components/domain-badges";
import { OverviewNumbers } from "@/components/overview/overview-numbers";
import { ApiErrorNotice, loadOrError } from "@/components/ui/api-error";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";
import { timeAgo } from "@/lib/format";
import type { AgentName } from "@/lib/types";

// Sample until the agents run for real (CP4).
const activity: {
  agent: AgentName;
  text: string;
  time: string;
  Icon: typeof UserPlus;
}[] = [
  {
    agent: "scheduler",
    text: "Booked a site visit for Rohan Mehta, Sat 11 AM",
    time: "4m",
    Icon: CalendarCheck,
  },
  {
    agent: "sales",
    text: "Asked for approval of a ₹5L discount for Priya Nair",
    time: "12m",
    Icon: ShieldCheck,
  },
  {
    agent: "sales",
    text: "Qualified Imran Shaikh: ₹60L, 2 BHK, investment",
    time: "38m",
    Icon: UserPlus,
  },
  {
    agent: "support",
    text: "Answered a Kharadi pricing question with 1 citation",
    time: "1h",
    Icon: MessageSquareReply,
  },
];

export default function OverviewPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="How Staffly is handling your leads."
      />
      <Suspense fallback={<NumbersSkeleton />}>
        <Numbers />
      </Suspense>
      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Approvals waiting"
            description="Customers waiting on an answer from your team"
            action={
              <Link
                href="/dashboard/approvals"
                className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
              >
                All approvals <ArrowRight className="size-3" />
              </Link>
            }
          />
          <Suspense fallback={<Skeleton className="mx-5 my-3 h-20" />}>
            <WaitingApprovals />
          </Suspense>
        </Card>

        <Card>
          <CardHeader
            title="Agent activity"
            description="What the AI did most recently"
            action={
              <Link
                href="/dashboard/traces"
                className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
              >
                Traces <ArrowRight className="size-3" />
              </Link>
            }
          />
          <SampleNote />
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

function SampleNote() {
  return (
    <p className="px-5 pt-2">
      <Badge>Sample data</Badge>
    </p>
  );
}

async function Numbers() {
  await connection();
  const stats = await loadOrError(() => api.overviewStats());
  if (stats instanceof ApiError)
    return <ApiErrorNotice error={stats} what="the overview" />;
  return <OverviewNumbers stats={stats} />;
}

function NumbersSkeleton() {
  return (
    <div role="status" aria-label="Loading overview">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

async function WaitingApprovals() {
  await connection();
  const pending = await loadOrError(() => api.listApprovals("pending"));
  if (pending instanceof ApiError)
    return (
      <div className="p-5">
        <ApiErrorNotice error={pending} what="the approvals" />
      </div>
    );
  if (pending.length === 0)
    return (
      <p className="px-5 py-6 text-sm text-muted">
        Nothing is waiting. All caught up.
      </p>
    );
  const now = new Date();
  return (
    <ul className="divide-y divide-border px-5 py-2">
      {pending.slice(0, 5).map((a) => (
        <li key={a.id} className="flex items-start gap-3 py-3">
          <AlertTriangle
            className={
              a.risk === "high"
                ? "mt-0.5 size-4 text-critical"
                : a.risk === "medium"
                  ? "mt-0.5 size-4 text-warning"
                  : "mt-0.5 size-4 text-muted"
            }
            aria-label={`${a.risk} risk`}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm">{a.summary}</p>
            <p className="mt-0.5 text-xs text-muted">
              {a.leadName} · {timeAgo(a.createdAt, now)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
