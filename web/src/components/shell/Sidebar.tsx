"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { workspace } from "@/lib/mockData";
import { formatRupees } from "@/lib/format";
import { isActive, navItems } from "./navItems";
import { Aside, Brand, Logo, Meter, MeterFill, Nav, NavLink, Spend } from "./Sidebar.styled";

/** The dashboard's side navigation, on medium and larger screens. `badges`: something to show after a nav item, by href. */
export function Sidebar({ badges = {} }: { badges?: Record<string, ReactNode> }) {
  const pathname = usePathname();
  const spendPct = Math.round((workspace.aiSpendThisMonthInr / workspace.aiSpendCapInr) * 100);

  return (
    <Aside>
      <Brand>
        <Logo>S</Logo>
        <span>Staffly</span>
      </Brand>

      <Nav aria-label="Main">
        {navItems.map(({ href, label, Icon }) => (
          <NavLink key={href} href={href} aria-current={isActive(href, pathname) ? "page" : undefined}>
            <Icon aria-hidden />
            <span>{label}</span>
            {badges[href]}
          </NavLink>
        ))}
      </Nav>

      <Spend>
        <div>
          <span>AI spend this month</span>
          <span className="tabular">{spendPct}%</span>
        </div>
        <Meter
          role="meter"
          aria-label="AI spend against monthly cap"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={spendPct}
        >
          <MeterFill $percent={spendPct} />
        </Meter>
        <p className="tabular">
          {formatRupees(workspace.aiSpendThisMonthInr, 0)} of {formatRupees(workspace.aiSpendCapInr, 0)} cap
        </p>
      </Spend>
    </Aside>
  );
}
