"use client";

import { Check, MapPin, Pencil, Trash2 } from "lucide-react";
import { Badge, Button, CheckboxLabel, ErrorText } from "@/components/ui";
import { formatPriceRange } from "@/lib/format";
import { statusLabel } from "@/lib/projects";
import type { Project } from "@/lib/types";
import { Points } from "./Points";
import {
  Badges,
  Body,
  CardFrame,
  Configurations,
  Footer,
  Head,
  Heading,
  Note,
  Place,
  Source,
} from "./ProjectCard.styled";
import { useProjectCard } from "./useProjectCard";

/** A project as the AI sees it: where, what it costs, and why buyers like it. */
export function ProjectCard({ project, onEdit }: { project: Project; onEdit: () => void }) {
  const card = useProjectCard(project);

  return (
    <CardFrame aria-label={project.name} role="article" $dim={!card.active} $review={project.needsReview}>
      <Body>
        <Head>
          <Heading>
            <h2>{project.name}</h2>
            <Place>
              <MapPin aria-hidden />
              {[project.locality, project.city].filter(Boolean).join(", ")}
            </Place>
          </Heading>
          <Badges>
            {project.needsReview && <Badge tone="warning">Needs review</Badge>}
            {!card.active && <Badge>Not suggested</Badge>}
            <Badge tone={project.status === "ready" ? "good" : "accent"}>{statusLabel(project.status)}</Badge>
          </Badges>
        </Head>

        {project.possession && <Note>Possession: {project.possession}</Note>}

        {project.configurations.length > 0 ? (
          <Configurations>
            <tbody>
              {project.configurations.map((c, i) => (
                <tr key={`${c.label}-${i}`}>
                  <td>{c.label}</td>
                  <td>{c.carpetSqft ? `${c.carpetSqft} sq ft` : ""}</td>
                  <td className="tabular">{formatPriceRange(c.priceMinInr, c.priceMaxInr)}</td>
                </tr>
              ))}
            </tbody>
          </Configurations>
        ) : (
          <Note $italic>No configurations or prices yet.</Note>
        )}

        <Points title="Why buyers like it" points={project.highlights} />
        <Points title="For investors" points={project.investmentPoints} />

        <Footer>
          {project.needsReview && (
            <Button variant="primary" size="sm" disabled={card.pending} onClick={card.markReviewed}>
              <Check aria-hidden /> Details are right
            </Button>
          )}
          <Button size="sm" onClick={onEdit} disabled={card.pending}>
            <Pencil aria-hidden /> Edit
          </Button>
          <CheckboxLabel>
            <input
              type="checkbox"
              checked={card.active}
              disabled={card.pending}
              onChange={(e) => card.setSuggested(e.target.checked)}
            />
            AI can suggest it
          </CheckboxLabel>
          <Source>{project.source === "document" ? "Found in a document" : "Added by hand"}</Source>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Remove ${project.name}`}
            disabled={card.pending}
            onClick={card.remove}
          >
            <Trash2 aria-hidden />
          </Button>
        </Footer>
        {card.error && <ErrorText $small>{card.error}</ErrorText>}
      </Body>
    </CardFrame>
  );
}
