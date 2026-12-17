"use client";

import Link from "next/link";
import { Aside, Related, TocList, TocTitle } from "./Contents.styled";
import type { ContentsItem } from "./LegalShell.types";
import { useActiveSection } from "./useActiveSection";

const legalPages = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/data-deletion", label: "Data deletion" },
  { href: "/contact", label: "Contact" },
];

// The sticky "On this page" list beside a policy. Marks the section being read.
export function Contents({ items, current }: { items: ContentsItem[]; current: string }) {
  const active = useActiveSection(items.map((i) => i.id));

  return (
    <Aside>
      <nav aria-label="On this page">
        <TocTitle>On this page</TocTitle>
        <TocList>
          {items.map((i) => (
            <li key={i.id}>
              <a href={`#${i.id}`} aria-current={active === i.id ? "true" : undefined}>
                {i.title}
              </a>
            </li>
          ))}
        </TocList>
      </nav>
      <Related aria-label="Other pages">
        <TocTitle>Other pages</TocTitle>
        <ul>
          {legalPages
            .filter((p) => p.href !== current)
            .map((p) => (
              <li key={p.href}>
                <Link href={p.href}>{p.label}</Link>
              </li>
            ))}
        </ul>
      </Related>
    </Aside>
  );
}
