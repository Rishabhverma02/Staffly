"use client";

import type { ReactNode } from "react";
import { site } from "@/components/site/info";
import { Container, Eyebrow } from "@/components/site/ui";
import { Contents } from "./Contents";
import { Body, Intro, Layout, Masthead, Meta } from "./styled";

export type LegalSection = { id: string; title: string; body: ReactNode };

// Layout for the policy pages: a title block, then the sections with a sticky table of contents.
export function LegalShell({
  title,
  path,
  intro,
  sections,
}: {
  title: string;
  path: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <>
      <Masthead>
        <Container>
          <Eyebrow>Legal</Eyebrow>
          <h1>{title}</h1>
          <Intro>{intro}</Intro>
          <Meta>Last updated: {site.updated}</Meta>
        </Container>
      </Masthead>
      <Layout>
        <Contents items={sections.map(({ id, title }) => ({ id, title }))} current={path} />
        <Body>
          {sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`}>
              <h2 id={`${s.id}-title`}>{s.title}</h2>
              {s.body}
            </section>
          ))}
        </Body>
      </Layout>
    </>
  );
}
