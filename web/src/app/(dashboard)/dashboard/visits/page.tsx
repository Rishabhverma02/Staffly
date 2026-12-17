import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApiErrorNotice, PageHeader } from "@/components/ui";
import { loadOrError } from "@/lib/apiErrors";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";
import { activeTemplate } from "@/lib/template";
import { VisitsSkeleton, VisitsTabs, VisitsView } from "./_components";

export const metadata: Metadata = { title: "Visits" };

type Props = Pick<PageProps<"/dashboard/visits">, "searchParams">;

async function Visits({ searchParams }: Props) {
  const past = (await searchParams).when === "past";
  await connection();
  const visits = await loadOrError(() => api.listBookings({ when: past ? "past" : "upcoming" }));
  if (visits instanceof ApiError) return <ApiErrorNotice error={visits} what="your visits" />;
  return (
    <VisitsView visits={visits} now={new Date().toISOString()} past={past} booking={activeTemplate.bookingNoun} />
  );
}

async function Tabs({ searchParams }: Props) {
  return <VisitsTabs past={(await searchParams).when === "past"} />;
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
      <Suspense fallback={<VisitsSkeleton />}>
        <Visits searchParams={searchParams} />
      </Suspense>
    </>
  );
}
