"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { workspace } from "@/lib/mock-data";
import { cn, formatInr } from "@/lib/utils";
import { navItems } from "./nav-items";

/** `badges`: something to show after a nav item, by href (the layout passes the live approvals count). */
export function Sidebar({ badges = {} }: { badges?: Record<string, React.ReactNode> }) {
  const pathname = usePathname();
  const spendPct = Math.round((workspace.aiSpendThisMonthInr / workspace.aiSpendCapInr) * 100);

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-surface md:flex">
      <div className="flex h-14 items-center gap-2 px-5">
        <span className="flex size-7 items-center justify-center rounded-lg bg-accent text-sm font-bold text-accent-fg">
          S
        </span>
        <span className="font-semibold tracking-tight">Staffly</span>
      </div>

      <nav aria-label="Main" className="flex-1 space-y-0.5 px-3 py-2">
        {navItems.map(({ href, label, Icon }) => {
          const active = href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors",
                active ? "bg-subtle font-medium text-fg" : "text-muted hover:bg-subtle hover:text-fg",
              )}
            >
              <Icon className="size-4" aria-hidden />
              <span className="flex-1">{label}</span>
              {badges[href]}
            </Link>
          );
        })}
      </nav>

      <div className="m-3 rounded-lg border border-border p-3">
        <div className="flex items-baseline justify-between text-xs">
          <span className="text-muted">AI spend this month</span>
          <span className="tabular font-medium">{spendPct}%</span>
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-accent-soft"
          role="meter"
          aria-label="AI spend against monthly cap"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={spendPct}
        >
          <div className="h-full rounded-full bg-accent" style={{ width: `${spendPct}%` }} />
        </div>
        <p className="tabular mt-2 text-[11px] text-muted">
          {formatInr(workspace.aiSpendThisMonthInr, 0)} of {formatInr(workspace.aiSpendCapInr, 0)} cap
        </p>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto border-b border-border bg-surface px-3 py-2 md:hidden">
      {navItems.map(({ href, label }) => {
        const active = href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "whitespace-nowrap rounded-md px-2.5 py-1 text-xs",
              active ? "bg-subtle font-medium" : "text-muted",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
