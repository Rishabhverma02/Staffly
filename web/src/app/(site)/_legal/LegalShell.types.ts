import type { ReactNode } from "react";

/** One section of a policy: its anchor id, heading, and text. */
export type LegalSection = { id: string; title: string; body: ReactNode };

/** An entry in the "On this page" list. */
export type ContentsItem = Pick<LegalSection, "id" | "title">;

export type LegalShellProps = {
  title: string;
  /** This page's path, so the "Other pages" list can leave it out. */
  path: string;
  intro: ReactNode;
  sections: LegalSection[];
};
