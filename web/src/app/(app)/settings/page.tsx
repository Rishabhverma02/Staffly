import { CircleCheck, Mail, MessageCircle, Hash, Sheet } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CalendarConnection, type ConnectOutcome } from "@/components/settings/calendar-connection";
import { PersonaForm } from "@/components/settings/persona-form";
import { ReplyReviewForm } from "@/components/settings/reply-review-form";
import { VisitHoursForm } from "@/components/settings/visit-hours-form";
import { ApiErrorNotice, loadOrError } from "@/components/ui/api-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";
import { workspace } from "@/lib/mock-data";
import { activeTemplate } from "@/lib/template";
import { formatInr } from "@/lib/utils";

export const metadata: Metadata = { title: "Settings" };

const integrations = [
  { name: "WhatsApp Business", detail: "+91 20•••• 4100 · Cloud API", Icon: MessageCircle, connected: true },
  { name: "Gmail", detail: "sales@sharmarealty.example", Icon: Mail, connected: true },
  { name: "Google Sheets (CRM)", detail: "Not connected", Icon: Sheet, connected: false },
  { name: "Slack", detail: "Alerts to #leads", Icon: Hash, connected: false },
];

const guardrails = [
  { label: "Monthly AI spend cap", value: formatInr(workspace.aiSpendCapInr, 0), hint: "The AI pauses and alerts you at the cap." },
  { label: "Visits outside visit hours", value: "Go to a person", hint: "The AI only books free slots inside your visit hours." },
  { label: "Prompt-injection protection", value: "On", hint: "Suspicious messages are blocked and logged." },
  { label: "Mask phone numbers & emails", value: "On", hint: "PII is masked before any LLM call." },
];

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
      <span className="tabular text-sm font-medium">{value}</span>
    </div>
  );
}

async function AssistantSettings() {
  await connection();
  const tenant = await loadOrError(() => api.getTenant());
  if (tenant instanceof ApiError) return <ApiErrorNotice error={tenant} what="the AI assistant settings" />;
  return <PersonaForm persona={tenant.persona} business={tenant.name} />;
}

async function ReplyReviewSettings() {
  await connection();
  const review = await loadOrError(() => api.getReplyReview());
  if (review instanceof ApiError) return <ApiErrorNotice error={review} what="the reply review setting" />;
  return <ReplyReviewForm mode={review.replyReview} />;
}

async function VisitHoursSettings() {
  await connection();
  const hours = await loadOrError(() => api.getVisitHours());
  if (hours instanceof ApiError) return <ApiErrorNotice error={hours} what="the visit hours" />;
  return <VisitHoursForm hours={hours} booking={activeTemplate.bookingNoun} />;
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function CalendarSettings({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const status = await loadOrError(() => api.getCalendarStatus());
  if (status instanceof ApiError) return <ApiErrorNotice error={status} what="the Google Calendar connection" />;
  const one = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : undefined);
  const outcome: ConnectOutcome | undefined =
    one("calendar") === "connected"
      ? { ok: true, copied: Number(one("copied") ?? 0) }
      : one("calendar") === "error"
        ? { ok: false, reason: one("reason") ?? "Google didn't connect" }
        : undefined;
  return <CalendarConnection status={status} outcome={outcome} booking={activeTemplate.bookingNoun} />;
}

export default function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Settings" description="Workspace, industry template, connected tools and safety limits." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader
            title="AI assistant"
            description="Who your customers chat with on WhatsApp. It writes like a member of your sales team."
          />
          <CardBody>
            <Suspense fallback={<Skeleton className="h-48" />}>
              <AssistantSettings />
            </Suspense>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2" id="reply-review">
          <CardHeader
            title="Reply review"
            description="Which AI replies wait in Approvals before they reach the customer. You can send them as written, edit them, or ask the AI to rewrite."
          />
          <CardBody>
            <Suspense fallback={<Skeleton className="h-40" />}>
              <ReplyReviewSettings />
            </Suspense>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Visit hours"
            description={`When customers can book a ${activeTemplate.bookingNoun}. The AI offers free times inside these hours and confirms the one they choose.`}
          />
          <CardBody>
            <Suspense fallback={<Skeleton className="h-40" />}>
              <VisitHoursSettings />
            </Suspense>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2" id="calendar">
          <CardHeader
            title="Google Calendar"
            description={`Copy every ${activeTemplate.bookingNoun} to your Google Calendar, and keep its busy times free of visits.`}
          />
          <CardBody>
            <Suspense fallback={<Skeleton className="h-20" />}>
              <CalendarSettings searchParams={searchParams} />
            </Suspense>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Workspace" />
          <CardBody className="divide-y divide-border py-2">
            <Row label="Business name" value={workspace.name} />
            <Row label="Plan" value={workspace.plan} />
            <Row label="Reply languages" value="English, Hindi, Hinglish" hint="The AI replies in the customer's language." />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Industry template"
            description="Sets qualification questions, pipeline stages and follow-up sequences."
          />
          <CardBody>
            <div className="flex items-center justify-between rounded-lg border border-accent/40 bg-accent-soft/40 px-4 py-3">
              <div>
                <p className="text-sm font-medium">{activeTemplate.name}</p>
                <p className="mt-0.5 text-xs text-muted">
                  Asks: {activeTemplate.qualificationFields.map((f) => f.label.toLowerCase()).join(", ")}
                </p>
              </div>
              <Badge tone="accent">Active</Badge>
            </div>
            <div className="mt-2 flex items-center justify-between rounded-lg border border-border px-4 py-3 opacity-70">
              <div>
                <p className="text-sm font-medium">Coaching & admissions</p>
                <p className="mt-0.5 text-xs text-muted">Course, exam, batch timing, parent or student</p>
              </div>
              <Badge>Coming soon</Badge>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Channels & tools" description="What the AI can read from and act on." />
          <ul className="divide-y divide-border px-5 py-2">
            {integrations.map(({ name, detail, Icon, connected }) => (
              <li key={name} className="flex items-center gap-3 py-3">
                <Icon className="size-4 text-muted" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{name}</p>
                  <p className="truncate text-xs text-muted">{detail}</p>
                </div>
                {connected ? (
                  <Badge tone="good">
                    <CircleCheck className="size-3" aria-hidden /> Connected
                  </Badge>
                ) : (
                  <Button size="sm">Connect</Button>
                )}
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Guardrails" description="Limits the AI cannot cross on its own." />
          <CardBody className="divide-y divide-border py-2">
            {guardrails.map((g) => (
              <Row key={g.label} {...g} />
            ))}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
