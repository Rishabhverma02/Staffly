// A server component: it has no state of its own, so it only arranges styled pieces.
import { Bell, ChevronsUpDown, Search } from "lucide-react";
import { IconButton, VisuallyHidden } from "@/components/ui";
import { workspace } from "@/lib/mock-data";
import { activeTemplate } from "@/lib/template";
import { ThemeToggle } from "./ThemeToggle";
import { Avatar, Bar, End, SearchField, WorkspaceButton } from "./Topbar.styled";

/** The bar across the top of the dashboard: workspace, search, notifications, theme and account. */
export function Topbar() {
  return (
    <Bar>
      <WorkspaceButton type="button" aria-label="Switch workspace">
        <strong>{workspace.name}</strong>
        <small>· {activeTemplate.name}</small>
        <ChevronsUpDown aria-hidden />
      </WorkspaceButton>

      <End>
        <SearchField>
          <VisuallyHidden>Search</VisuallyHidden>
          <Search aria-hidden />
          <input type="search" placeholder="Search leads, chats…" />
        </SearchField>
        <IconButton type="button" aria-label="Notifications">
          <Bell />
        </IconButton>
        <ThemeToggle />
        <Avatar aria-label="Signed in as Anil Sharma">AS</Avatar>
      </End>
    </Bar>
  );
}
