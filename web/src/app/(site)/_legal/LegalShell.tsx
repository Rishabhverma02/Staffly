"use client";

import { Container, Eyebrow, site } from "@/components/site";
import { Contents } from "./Contents";
import { Body, Intro, Layout, Masthead, Meta } from "./LegalShell.styled";
import type { LegalShellProps } from "./LegalShell.types";

// Layout for the policy pages: a title block, then the sections with a sticky table of contents.
export function LegalShell({ title, path, intro, sections }: LegalShellProps) {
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
