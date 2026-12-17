"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { CardBody, CardBox, CardDescription, CardHeaderBox, CardTitle } from "./Card.styled";

export { CardBody };

/** A bordered panel. `interactive` highlights the border on hover, for cards that open something. */
export function Card({ interactive, ...props }: HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return <CardBox $interactive={interactive} {...props} />;
}

/** A card's title row, with an optional description and an action on the right. */
export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <CardHeaderBox className={className}>
      <div>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </div>
      {action}
    </CardHeaderBox>
  );
}
