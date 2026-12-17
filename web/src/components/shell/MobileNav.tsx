"use client";

import { usePathname } from "next/navigation";
import { Bar, BarLink } from "./MobileNav.styled";
import { isActive, navItems } from "./navItems";

/** The dashboard's navigation on small screens. */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <Bar aria-label="Main">
      {navItems.map(({ href, label }) => (
        <BarLink key={href} href={href} aria-current={isActive(href, pathname) ? "page" : undefined}>
          {label}
        </BarLink>
      ))}
    </Bar>
  );
}
