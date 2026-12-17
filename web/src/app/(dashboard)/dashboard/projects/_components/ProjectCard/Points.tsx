import { PointList, PointsHeading } from "./ProjectCard.styled";

/** A titled bullet list, or nothing when there are no points. */
export function Points({ title, points }: { title: string; points: string[] }) {
  if (!points.length) return null;
  return (
    <div>
      <PointsHeading>{title}</PointsHeading>
      <PointList>
        {points.map((point, i) => (
          <li key={i}>{point}</li>
        ))}
      </PointList>
    </div>
  );
}
