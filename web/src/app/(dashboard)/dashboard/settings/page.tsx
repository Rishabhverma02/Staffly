import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApiErrorNotice, CardBody, CardHeader, PageHeader } from "@/components/ui";
import { loadOrError } from "@/lib/apiErrors";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";
import { activeTemplate } from "@/lib/template";
import {
  CalendarConnection,
  calendarOutcome,
  GuardrailsCard,
  IntegrationsCard,
  PanelSkeleton,
  PersonaForm,
  SettingsGrid,
  TemplateCard,
  VisitHoursForm,
  WhatsAppConnection,
  WideCard,
  WorkspaceCard,
} from "./_components";

export const metadata: Metadata = { title: "Settings" };

async function AssistantSettings() {
  await connection();
  const tenant = await loadOrError(() => api.getTenant());
  if (tenant instanceof ApiError) return <ApiErrorNotice error={tenant} what="the AI assistant settings" />;
  return <PersonaForm persona={tenant.persona} business={tenant.name} />;
}

async function VisitHoursSettings() {
  await connection();
  const hours = await loadOrError(() => api.getVisitHours());
  if (hours instanceof ApiError) return <ApiErrorNotice error={hours} what="the visit hours" />;
  return <VisitHoursForm hours={hours} booking={activeTemplate.bookingNoun} />;
}

async function WhatsAppSettings() {
  await connection();
  const settings = await loadOrError(() => api.getWhatsApp());
  if (settings instanceof ApiError) return <ApiErrorNotice error={settings} what="the WhatsApp connection" />;
  return <WhatsAppConnection settings={settings} />;
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function CalendarSettings({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const status = await loadOrError(() => api.getCalendarStatus());
  if (status instanceof ApiError) return <ApiErrorNotice error={status} what="the Google Calendar connection" />;
  return <CalendarConnection status={status} outcome={calendarOutcome(params)} booking={activeTemplate.bookingNoun} />;
}

export default function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Settings" description="Workspace, industry template, connected tools and safety limits." />

      <SettingsGrid>
        <WideCard>
          <CardHeader
            title="AI assistant"
            description="Who your customers chat with on WhatsApp. It writes like a member of your sales team."
          />
          <CardBody>
            <Suspense fallback={<PanelSkeleton $height={192} />}>
              <AssistantSettings />
            </Suspense>
          </CardBody>
        </WideCard>

        <WideCard id="whatsapp">
          <CardHeader
            title="WhatsApp"
            description="Connect your WhatsApp Business number (Meta's Cloud API): customers who message it chat with the AI."
          />
          <CardBody>
            <Suspense fallback={<PanelSkeleton $height={160} />}>
              <WhatsAppSettings />
            </Suspense>
          </CardBody>
        </WideCard>

        <WideCard>
          <CardHeader
            title="Visit hours"
            description={`When customers can book a ${activeTemplate.bookingNoun}. The AI offers free times inside these hours and confirms the one they choose.`}
          />
          <CardBody>
            <Suspense fallback={<PanelSkeleton $height={160} />}>
              <VisitHoursSettings />
            </Suspense>
          </CardBody>
        </WideCard>

        <WideCard id="calendar">
          <CardHeader
            title="Google Calendar"
            description={`Copy every ${activeTemplate.bookingNoun} to your Google Calendar, and keep its busy times free of visits.`}
          />
          <CardBody>
            <Suspense fallback={<PanelSkeleton $height={80} />}>
              <CalendarSettings searchParams={searchParams} />
            </Suspense>
          </CardBody>
        </WideCard>

        <WorkspaceCard />
        <TemplateCard />
        <IntegrationsCard />
        <GuardrailsCard />
      </SettingsGrid>
    </>
  );
}
