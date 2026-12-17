"use client";

import type { ReactNode } from "react";
import { Description, HeaderActions, HeaderRow, Title } from "./PageHeader.styled";

/** The title at the top of a dashboard page, with an optional description and buttons. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <HeaderRow>
      <div>
        <Title>{title}</Title>
        {description && <Description>{description}</Description>}
      </div>
      {actions && <HeaderActions>{actions}</HeaderActions>}
    </HeaderRow>
  );
}
