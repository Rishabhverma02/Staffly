"use client";

import { Columns3, Rows3, Search } from "lucide-react";
import { countLabel } from "./leads.utils";
import { Count, SearchForm, SearchInput, Toolbar, ViewButton, ViewSwitch } from "./LeadsToolbar.styled";

export type LeadsLayout = "board" | "table";

const layouts = [
  { id: "board", label: "Pipeline", Icon: Columns3 },
  { id: "table", label: "Table", Icon: Rows3 },
] as const;

/** Board or table, a search box (it sets ?q= in the URL), and how many leads there are. */
export function LeadsToolbar({
  layout,
  onLayout,
  query,
  shown,
  total,
}: {
  layout: LeadsLayout;
  onLayout: (layout: LeadsLayout) => void;
  query?: string;
  shown: number;
  total: number;
}) {
  return (
    <Toolbar>
      <ViewSwitch role="group" aria-label="View">
        {layouts.map(({ id, label, Icon }) => (
          <ViewButton key={id} type="button" aria-pressed={layout === id} onClick={() => onLayout(id)}>
            <Icon /> {label}
          </ViewButton>
        ))}
      </ViewSwitch>
      <SearchForm action="/dashboard/leads" role="search">
        <Search aria-hidden />
        <SearchInput
          name="q"
          type="search"
          defaultValue={query}
          maxLength={100}
          aria-label="Search leads by name, phone or email"
          placeholder="Search name, phone, email"
        />
      </SearchForm>
      <Count>{countLabel(shown, total)}</Count>
    </Toolbar>
  );
}
