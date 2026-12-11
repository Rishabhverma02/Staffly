import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { DocumentsTable } from "@/components/knowledge/documents-table";
import { AddTextForm, TryQuestion, UploadForm } from "@/components/knowledge/knowledge-controls";
import { ApiErrorNotice, loadOrError } from "@/components/ui/api-error";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";

export const metadata: Metadata = { title: "Knowledge base" };

async function Documents() {
  await connection();
  const documents = await loadOrError(() => api.listDocuments());
  if (documents instanceof ApiError) return <ApiErrorNotice error={documents} what="the knowledge base" />;
  return (
    <Card className="overflow-x-auto">
      <DocumentsTable documents={documents} now={new Date().toISOString()} />
    </Card>
  );
}

export default function KnowledgePage() {
  return (
    <>
      <PageHeader
        title="Knowledge base"
        description="Brochures, price lists and FAQs the AI answers from. Every answer shows the document it came from."
      />

      <div className="grid gap-4 lg:grid-cols-2">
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
      </div>

      <div className="mt-4">
        <Suspense fallback={<Skeleton className="h-40" />}>
          <Documents />
        </Suspense>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Try a question"
          description="See which passages the AI would read before answering. Questions in Hinglish work too."
        />
        <CardBody>
          <TryQuestion />
        </CardBody>
      </Card>
    </>
  );
}
