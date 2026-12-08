"use client";

// The business's projects: what the AI matches buyers against. Projects the AI found in documents
// wait for the owner to check them before the AI suggests them.

import { Check, FileSearch, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import {
  deleteProjectAction,
  extractProjectsAction,
  markProjectReviewedAction,
  setProjectActiveAction,
  type ActionResult,
  type ExtractionResult,
} from "@/lib/actions";
import { formatPriceRange } from "@/lib/format";
import { draftFromProject, emptyDraft, statusLabel } from "@/lib/projects";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ProjectForm } from "./project-form";

export function ProjectsView({ projects }: { projects: Project[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const toReview = projects.filter((p) => p.needsReview).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm" onClick={() => setEditing("new")} disabled={editing === "new"}>
          <Plus className="size-3.5" aria-hidden /> Add project
        </Button>
        <FindInDocuments />
      </div>

      {toReview > 0 && (
        <p role="status" className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning-text">
          {toReview === 1 ? "1 project" : `${toReview} projects`} found in your documents{" "}
          {toReview === 1 ? "needs" : "need"} checking. The AI suggests a project once you&apos;ve checked its
          prices and details.
        </p>
      )}

      {editing === "new" && (
        <Card>
          <CardBody>
            <ProjectForm projectId={null} initial={emptyDraft()} onDone={() => setEditing(null)} />
          </CardBody>
        </Card>
      )}

      {projects.length === 0 && editing !== "new" ? (
        <Card>
          <CardBody className="text-center text-sm text-muted">
            No projects yet. Add one, or upload a brochure on the Knowledge base page and the AI will find the
            projects in it. Until then the AI understands what buyers need and a team member follows up.
          </CardBody>
        </Card>
      ) : (
        <ul aria-label="Projects" className="grid gap-4 lg:grid-cols-2">
          {projects.map((project) => (
            <li key={project.id}>
              {editing === project.id ? (
                <Card>
                  <CardBody>
                    <ProjectForm
                      projectId={project.id}
                      initial={draftFromProject(project)}
                      onDone={() => setEditing(null)}
                    />
                  </CardBody>
                </Card>
              ) : (
                <ProjectCard project={project} onEdit={() => setEditing(project.id)} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FindInDocuments() {
  const [outcome, setOutcome] = useState<ExtractionResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <Button
        size="sm"
        disabled={pending}
        onClick={() => startTransition(async () => setOutcome(await extractProjectsAction()))}
      >
        <FileSearch className="size-3.5" aria-hidden /> {pending ? "Reading documents…" : "Find projects in documents"}
      </Button>
      {outcome && (
        <p role={outcome.ok ? "status" : "alert"} className={cn("text-xs", outcome.ok ? "text-muted" : "text-critical-text")}>
          {outcome.ok ? outcome.result.detail : outcome.error}
        </p>
      )}
    </>
  );
}

function ProjectCard({ project, onEdit }: { project: Project; onEdit: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [active, setActive] = useOptimistic(project.isActive); // the box shows the change at once
  const act = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const outcome = await action();
      setError(outcome.ok ? null : outcome.error);
    });

  return (
    <Card
      aria-label={project.name}
      role="article"
      className={cn("h-full", !active && "opacity-70", project.needsReview && "border-warning-text/40")}
    >
      <CardBody className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold">{project.name}</h2>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <MapPin className="size-3" aria-hidden />
              {[project.locality, project.city].filter(Boolean).join(", ")}
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-1">
            {project.needsReview && <Badge tone="warning">Needs review</Badge>}
            {!active && <Badge>Not suggested</Badge>}
            <Badge tone={project.status === "ready" ? "good" : "accent"}>{statusLabel(project.status)}</Badge>
          </div>
        </div>

        {project.possession && <p className="text-xs text-muted">Possession: {project.possession}</p>}

        {project.configurations.length > 0 ? (
          <table className="w-full text-sm">
            <tbody>
              {project.configurations.map((c, i) => (
                <tr key={`${c.label}-${i}`} className="border-t border-border first:border-t-0">
                  <td className="py-1.5 font-medium">{c.label}</td>
                  <td className="py-1.5 text-muted">{c.carpetSqft ? `${c.carpetSqft} sq ft` : ""}</td>
                  <td className="py-1.5 text-right tabular">{formatPriceRange(c.priceMinInr, c.priceMaxInr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-xs italic text-muted">No configurations or prices yet.</p>
        )}

        <Points title="Why buyers like it" points={project.highlights} />
        <Points title="For investors" points={project.investmentPoints} />

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          {project.needsReview && (
            <Button
              variant="primary"
              size="sm"
              disabled={pending}
              onClick={() => act(() => markProjectReviewedAction(project.id))}
            >
              <Check className="size-3.5" aria-hidden /> Details are right
            </Button>
          )}
          <Button size="sm" onClick={onEdit} disabled={pending}>
            <Pencil className="size-3.5" aria-hidden /> Edit
          </Button>
          <label className="inline-flex items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              checked={active}
              disabled={pending}
              onChange={(e) => {
                const next = e.target.checked;
                startTransition(async () => {
                  setActive(next);
                  const outcome = await setProjectActiveAction(project.id, next);
                  setError(outcome.ok ? null : outcome.error);
                });
              }}
            />
            AI can suggest it
          </label>
          <span className="ml-auto text-xs text-muted">
            {project.source === "document" ? "Found in a document" : "Added by hand"}
          </span>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Remove ${project.name}`}
            disabled={pending}
            onClick={() => {
              if (window.confirm(`Remove “${project.name}”? The AI will stop suggesting it.`)) {
                act(() => deleteProjectAction(project.id));
              }
            }}
          >
            <Trash2 className="size-3.5" aria-hidden />
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-xs text-critical-text">
            {error}
          </p>
        )}
      </CardBody>
    </Card>
  );
}

function Points({ title, points }: { title: string; points: string[] }) {
  if (!points.length) return null;
  return (
    <div>
      <h3 className="text-xs font-medium text-muted">{title}</h3>
      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm">
        {points.map((point, i) => (
          <li key={i}>{point}</li>
        ))}
      </ul>
    </div>
  );
}
