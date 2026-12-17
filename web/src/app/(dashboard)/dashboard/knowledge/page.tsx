import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ApiErrorNotice, Card, CardBody, CardHeader, PageHeader } from "@/components/ui";
import { loadOrError } from "@/lib/apiErrors";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";
import {
  AddTextForm,
  DocumentsSkeleton,
  DocumentsTable,
  FormColumns,
  Section,
  SectionCard,
  TableCard,
  TryQuestion,
  UploadForm,
} from "./_components";

export const metadata: Metadata = { title: "Knowledge base" };

async function Documents() {
  await connection();
  const documents = await loadOrError(() => api.listDocuments());
  if (documents instanceof ApiError) return <ApiErrorNotice error={documents} what="the knowledge base" />;
  return (
    <TableCard>
      <DocumentsTable documents={documents} now={new Date().toISOString()} />
    </TableCard>
  );
}

export default function KnowledgePage() {
  return (
    <>
      <PageHeader
        title="Knowledge base"
        description="Brochures, price lists and FAQs the AI answers from. Every answer shows the document it came from."
      />

      <FormColumns>
        <Card>
          <CardHeader title="Upload a file" description="The AI reads it, and can use it from the next message." />
          <CardBody>
            <UploadForm />
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title="Or type it in"
            description="FAQs, payment plans, office timings: anything customers ask that isn't in a file."
          />
          <CardBody>
            <AddTextForm />
          </CardBody>
        </Card>
      </FormColumns>

      <Section>
        <Suspense fallback={<DocumentsSkeleton />}>
          <Documents />
        </Suspense>
      </Section>

      <SectionCard>
        <CardHeader
          title="Try a question"
          description="See which passages the AI would read before answering. Questions in Hinglish work too."
        />
        <CardBody>
          <TryQuestion />
        </CardBody>
      </SectionCard>
    </>
  );
}
