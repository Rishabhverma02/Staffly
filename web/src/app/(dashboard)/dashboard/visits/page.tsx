import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { VisitsView } from "@/components/visits/visits-view";
import { ApiErrorNotice, loadOrError } from "@/components/ui/api-error";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";
import { activeTemplate } from "@/lib/template";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Visits" };

async function Visits({ searchParams }: Pick<PageProps<"/dashboard/visits">, "searchParams">) {
  const { when } = await searchParams;
  await connection();
  const past = when === "past";
  const visits = await loadOrError(() => api.listBookings({ when: past ? "past" : "upcoming" }));
  if (visits instanceof ApiError) return <ApiErrorNotice error={visits} what="your visits" />;
  return (
    <VisitsView visits={visits} now={new Date().toISOString()} past={past} booking={activeTemplate.bookingNoun} />
  );
}

async function Tabs({ searchParams }: Pick<PageProps<"/dashboard/visits">, "searchParams">) {
  const { when } = await searchParams;
  const past = when === "past";
  const tab = (active: boolean) =>
    cn("rounded-md px-3 py-1.5 text-xs font-medium", active ? "bg-surface shadow-sm" : "text-muted hover:text-inherit");
  return (
    <nav aria-label="Which visits" className="mb-4 inline-flex gap-1 rounded-lg bg-subtle p-1">
      <Link href="/dashboard/visits" className={tab(!past)} aria-current={!past ? "page" : undefined}>
        Upcoming
      </Link>
      <Link href="/dashboard/visits?when=past" className={tab(past)} aria-current={past ? "page" : undefined}>
        Past
      </Link>
    </nav>
  );
}

export default function VisitsPage({ searchParams }: PageProps<"/dashboard/visits">) {
  return (
    <>
      <PageHeader
        title="Visits"
        description="Booked by the AI when a customer agrees to a free time in a chat. Reschedule or cancel here, and the AI tells the customer."
      />
      <Suspense fallback={null}>
        <Tabs searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-40" />}>
        <Visits searchParams={searchParams} />
      </Suspense>
    </>
  );
}
