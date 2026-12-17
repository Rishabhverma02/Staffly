"use client";

// The business's projects: what the AI matches buyers against. Projects the AI found in documents
// wait for the owner to check them before the AI suggests them.

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button, Card, CardBody } from "@/components/ui";
import { draftFromProject, emptyDraft } from "@/lib/projects";
import type { Project } from "@/lib/types";
import { FindInDocuments } from "./FindInDocuments";
import { ProjectCard } from "./ProjectCard";
import { ProjectForm } from "./ProjectForm";
import { EmptyBody, Layout, ProjectList, ReviewNote, Toolbar } from "./ProjectsView.styled";

export function ProjectsView({ projects }: { projects: Project[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const toReview = projects.filter((p) => p.needsReview).length;
  const stopEditing = () => setEditing(null);

  return (
    <Layout>
      <Toolbar>
        <Button variant="primary" size="sm" onClick={() => setEditing("new")} disabled={editing === "new"}>
          <Plus aria-hidden /> Add project
        </Button>
        <FindInDocuments />
      </Toolbar>

      {toReview > 0 && (
        <ReviewNote>
          {toReview === 1 ? "1 project" : `${toReview} projects`} found in your documents{" "}
          {toReview === 1 ? "needs" : "need"} checking. The AI suggests a project once you&apos;ve checked its
          prices and details.
        </ReviewNote>
      )}

      {editing === "new" && (
        <Card>
          <CardBody>
            <ProjectForm projectId={null} initial={emptyDraft()} onDone={stopEditing} />
          </CardBody>
        </Card>
      )}

      {projects.length === 0 && editing !== "new" ? (
        <Card>
          <EmptyBody>
            No projects yet. Add one, or upload a brochure on the Knowledge base page and the AI will find the
            projects in it. Until then the AI understands what buyers need and a team member follows up.
          </EmptyBody>
        </Card>
      ) : (
        <ProjectList aria-label="Projects">
          {projects.map((project) => (
            <li key={project.id}>
              {editing === project.id ? (
                <Card>
                  <CardBody>
                    <ProjectForm projectId={project.id} initial={draftFromProject(project)} onDone={stopEditing} />
                  </CardBody>
                </Card>
              ) : (
                <ProjectCard project={project} onEdit={() => setEditing(project.id)} />
              )}
            </li>
          ))}
        </ProjectList>
      )}
    </Layout>
  );
}
