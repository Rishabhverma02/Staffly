"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Aside, Related, TocList, TocTitle } from "./styled";

const legalPages = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/data-deletion", label: "Data deletion" },
  { href: "/contact", label: "Contact" },
];

// The sticky "On this page" list beside a policy. Marks the section being read.
export function Contents({ items, current }: { items: { id: string; title: string }[]; current: string }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const seen = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = items.find((i) => seen.get(i.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-80px 0px -60% 0px" },
    );
    for (const i of items) {
      const el = document.getElementById(i.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);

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
