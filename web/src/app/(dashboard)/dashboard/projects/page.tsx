import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProjectsView } from "@/components/projects/projects-view";
import { ApiErrorNotice, loadOrError } from "@/components/ui/api-error";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/api-client";

export const metadata: Metadata = { title: "Projects" };

async function Projects() {
  await connection();
  const projects = await loadOrError(() => api.listProjects());
  if (projects instanceof ApiError) return <ApiErrorNotice error={projects} what="your projects" />;
  return <ProjectsView projects={projects} />;
}

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="What you sell. The AI suggests only projects that fit the buyer's city, budget and needs, and asks before showing anything above their budget."
      />
      <Suspense fallback={<Skeleton className="h-40" />}>
        <Projects />
      </Suspense>
    </>
  );
}
