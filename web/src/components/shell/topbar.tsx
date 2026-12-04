import { Bell, ChevronsUpDown, Search } from "lucide-react";
import { activeTemplate } from "@/lib/template";
import { workspace } from "@/lib/mock-data";
import { ThemeToggle } from "./theme-toggle";

export function Topbar() {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-border bg-surface/85 px-4 backdrop-blur md:px-6">
      <button
        type="button"
        className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-subtle"
        aria-label="Switch workspace"
      >
        <span className="font-medium">{workspace.name}</span>
        <span className="hidden text-xs text-muted sm:inline">· {activeTemplate.name}</span>
        <ChevronsUpDown className="size-3.5 text-muted" />
      </button>

      <div className="ml-auto flex items-center gap-1">
        <label className="relative hidden sm:block">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            placeholder="Search leads, chats…"
            className="h-9 w-64 rounded-lg border border-border bg-bg pr-3 pl-8 text-sm outline-none placeholder:text-muted focus:border-accent"
          />
        </label>
        <button
          type="button"
          aria-label="Notifications"
          className="inline-flex size-9 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-fg"
        >
          <Bell className="size-4" />
        </button>
        <ThemeToggle />
        <span
          className="ml-1 flex size-8 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent"
          aria-label="Signed in as Anil Sharma"
        >
          AS
        </span>
      </div>
    </header>
  );
}
