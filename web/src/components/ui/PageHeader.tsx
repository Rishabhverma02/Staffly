"use client";

import type { ReactNode } from "react";
import { HeaderActions, HeaderRow } from "./PageHeader.styled";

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
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <HeaderActions>{actions}</HeaderActions>}
    </HeaderRow>
  );
}
