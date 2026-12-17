# Frontend structure

How the web app (`web/`) is organised, and the rules to follow when you add to it. The aim: open any folder and know where everything is.

> The website and every dashboard page follow these rules: see `web/src/app/(site)` and `web/src/app/(dashboard)/dashboard/*/_components` for working examples, and `contact/_components/ContactForm/` for a full component folder.

## The short version

- Pages (`page.tsx`) are thin and run on the server. They set metadata, load data and arrange sections.
- UI lives in components. Each component's styles, types and logic sit next to it, in files that share its name.
- Styling uses **styled-components** only, with values from the theme.
- Keep code next to the route that uses it. Move it to `src/components/` when a second route needs it.

## Folder map

```
web/src/
  app/                        Routes only (Next.js App Router)
    (site)/                   Public website: home, contact, policies
      page.tsx
      _landing/               Home page sections (private folder: not a route)
      _legal/                 Shared layout for the policy pages
      contact/
        page.tsx
        _components/          Parts used only by /contact
    (dashboard)/dashboard/    The logged-in app
      page.tsx                Overview
      _overview/              Parts of the overview (a `_components/` here would look shared by every page below)
      inbox/
        page.tsx
        _components/          Parts used only by /dashboard/inbox
  components/
    ui/                       Shared building blocks: Button, Card, Badge, Container…
    site/                     Website header and footer
    shell/                    Dashboard sidebar and top bar
    conversation/             Chat screen parts shared by the inbox and the test chat
  hooks/                      Hooks used by more than one feature (useServerAction)
  lib/                        Code that isn't React: API client (apiClient.ts, api.ts), Server Actions, formatting
  styles/                     Theme, global styles, styled-components setup
  types/                      Shared domain types, one file per area (lead.ts, visit.ts…); import from "@/types"
  test/                       Test fixtures and helpers
```

Folders whose names start with `_` are **private**: Next.js never turns them into URLs. Use them for anything inside `app/` that isn't a route.

## Naming

| What | Style | Example |
|---|---|---|
| Folders and routes | kebab-case | `data-deletion/`, `test-chat/` |
| Component files | PascalCase, same name as the component | `LeadsTable.tsx` → `export function LeadsTable()` |
| A component's styles, types, tests | Component name + suffix | `LeadsTable.styled.ts`, `LeadsTable.types.ts`, `LeadsTable.test.tsx` |
| Hooks | `use` + PascalCase | `useLeadsTable.ts` |
| Other modules | camelCase | `apiClient.ts`, `format.ts`, `content.ts` |
| Next.js special files | Next.js's names | `page.tsx`, `layout.tsx`, `error.tsx` |
| Their styles | Special file name + `.styled.ts` | `layout.styled.ts`, `error.styled.ts` |

Name files after the component, not `styled.ts` or `types.ts`: with ten tabs open, `Hero.styled.ts` tells you where you are, and you can find any file by searching for its name.

## One component, from small to large

**Start as one file**, plus its styles:

```
_components/
  Hero.tsx
  Hero.styled.ts
```

**Make it a folder** once it needs more than those two: a hook, types, utils or a subcomponent. (A test alone doesn't count.)

```
_components/
  Team/
    Team.tsx              UI only
    Team.styled.ts        styled-components
    Team.types.ts         types, if other files need them
    useTeam.ts            state, effects, data calls
    team.utils.ts         plain functions (no React)
    Team.test.tsx         tests
    TeamCard.tsx          a piece only Team uses
    index.ts              export { Team } from "./Team";
```

Split a file when it gets past about **250 lines**: logic goes to the hook, plain functions go to utils, parts of the UI become subcomponents.

## What goes in each file

**`page.tsx`**: a server component. It sets metadata, loads data and passes it down as props. No styles, no hooks, no `"use client"`.

```tsx
// app/(dashboard)/dashboard/leads/page.tsx
import { getLeads } from "@/lib/api";
import { LeadsTable } from "./_components";

export const metadata = { title: "Leads" };

export default async function LeadsPage() {
  const leads = await getLeads();
  return <LeadsTable leads={leads} />;
}
```

**`Team.tsx`**: the UI. It reads like the screen it draws. It starts with `"use client"`, because styled-components need the browser.

```tsx
"use client";

import { Card, Grid } from "./Team.styled";
import type { TeamProps } from "./Team.types";
import { useTeam } from "./useTeam";

export function Team({ members }: TeamProps) {
  const { visible, showAll, toggle } = useTeam(members);
  return (
    <Grid>
      {visible.map((m) => <Card key={m.id}>{m.name}</Card>)}
      <button onClick={toggle}>{showAll ? "Show less" : "Show all"}</button>
    </Grid>
  );
}
```

**`useTeam.ts`**: the component's logic (state, effects, calls to Server Actions, messages). It returns only what the UI needs: values and handlers.

```ts
import { useState } from "react";
import type { Member } from "./Team.types";

export function useTeam(members: Member[]) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? members : members.slice(0, 6);
  return { visible, showAll, toggle: () => setShowAll((s) => !s) };
}
```

**`Team.styled.ts`**: styled-components only, with no JSX and no logic. It starts with `"use client"` (styled-components only run in the browser), so importing it from anywhere is safe.

Styles used by several components in one folder go in `shared.styled.ts` in that folder (see `_landing/shared.styled.ts`).

**`Team.types.ts`**: props and data shapes. Types used across features (such as `Lead`) belong in `src/types/`.

**`team.utils.ts`**: plain functions with no React. They are the easiest code to test, so move logic here whenever it doesn't need state.

## Server and client

- `page.tsx` and `layout.tsx` stay server components.
- Put `"use client"` on the components that render styled-components, use state or effects, or handle events, and nowhere higher.
- Load data on the server and pass it down as props. Changes go through Server Actions in `src/lib/actions.ts`.
- Every `*.styled.ts` file starts with `"use client"`. Without it, a server file that imports it (even through an `index.ts`) fails to build.
- A server component may still arrange styled pieces, as long as it passes them only plain props (text, numbers, other elements; no functions). `ApiErrorNotice`, `Topbar` and the dashboard `layout.tsx` work this way, and stay on the server.
- Code that imports `src/lib/api.ts` (which is `server-only`) must not be listed in an `index.ts` that client code imports, or the client import breaks. Import it by its own path instead, as the dashboard layout does with `@/components/shell/PendingBadge`.

## Imports and index files

- Use the `@/` alias instead of long relative paths: `import { Button } from "@/components/ui"`.
- Add an `index.ts` at a **feature boundary** (a `_components/` folder, a component folder, `components/ui/`). It lists what the rest of the app may use:
  ```ts
  export { Hero } from "./Hero";
  export { Team } from "./Team";
  ```
- Name each export; don't use `export *`. It hides what a folder offers, skips default exports, and can pull client code into server files.
- Inside a feature, import files directly (`./Team.styled`), not through its own `index.ts`. That avoids circular imports.
- No `index.ts` inside route folders.

## Exports

- Components, hooks and functions use **named exports**: `export function Hero()`.
- Use `export default` only where Next.js requires it: `page`, `layout`, `error`, `loading`, `not-found`.

## Styling rules

- Take every colour, size, radius, shadow and breakpoint from the theme in `src/styles/theme.ts` (`${({ theme }) => theme.color.ink}`); never type a hex value into a component.
- For a see-through version of a theme colour, use `alpha`: `${({ theme }) => alpha(theme.color.brand, 0.2)}`.
- Props that only steer styles start with `$` (`$variant`, `$active`), so they never reach the HTML.
- No inline `style={{…}}`. Write a styled component, even a small one. The one exception: a position that changes on every pointer move, or comes from data with many possible values (a chart tooltip, a bar on a timeline), goes in `.attrs(() => ({ style }))` on the styled component, so it does not create a new class for each value. See `LineChart.styled.ts` and `RunDetail.styled.ts`.
- Use the shared pieces in `components/ui` before writing a new one: `Button` (it sizes its own icons: 14px in `sm`, 16px in `md`), `Badge`, `Card`, `TextInput`/`TextArea`/`Select`/`FieldLabel`, `ErrorText`, `CheckboxLabel`, `RowLink` for lists of things to open, and `DataTable` with `Th`/`Td` for tables of records.
- In a form, a field under its label is `FormInput`, `FormSelect` or `FormTextArea`: full width, 4px below the label. See `leads/_components/AddLead/AddLeadForm.tsx`.
- Space a component's children with flex or grid `gap`, not `& > * + * { margin-top }`. A child that resets its own margin (`margin: 0`) silently wins over the parent's rule.
- A component that takes children or a slot (`actions`, `action`) styles its own parts as their own styled components, never with element rules such as `h1 { … }` or `p { … }` on its box. Element rules reach into whatever is passed in: `PageHeader` once styled every `p` in its actions, including the Add lead form's note.
- Write line heights as ratios where a block holds smaller text: 14px text with `line-height: ${20 / 14};` (20px lines), not `line-height: 20px`. A badge or 12px note inside then gets a line that fits its own size; a fixed 20px makes it taller.
- Media queries use the theme's breakpoints: `${({ theme }) => theme.mobile} { … }`.

### The dashboard's theme

- The website uses the top level of the theme (`theme.color`, `theme.mobile`…). The dashboard uses `theme.app`: `theme.app.color.surface`, `theme.app.radius.md`, and the breakpoints `theme.app.sm`/`md`/`lg`/`xl` (640/768/1024/1280px), used as `${({ theme }) => theme.app.lg} { … }`.
- Dashboard colours have a light and a dark value, listed in `src/styles/appPalette.ts`. `AppGlobalStyle` writes them as CSS variables (`--surface`, `--accent-soft`…), and `theme.app.color.surface` is just `var(--surface)`. Switching mode only changes `data-theme` on `<html>`: nothing re-renders and nothing flashes.
- To add a colour, add it to both modes in `appPalette.ts`; the variable and `theme.app.color` entry follow on their own. `alpha` works on these colours too.

### The dashboard's base reset

`AppGlobalStyle` starts the dashboard from a clean base (`src/styles/appReset.styled.ts`): no margins or padding on any element, headings at the size of the text around them, unstyled lists and links, tables with collapsed borders, form fields that inherit the page font and have no background, `code` in the mono font, and a page line height of 1.5. So a new component sets every margin, size and weight it wants; it never has to undo a browser default.

The reset's rules are as weak as CSS allows, so any styled component overrides them. Change the reset itself with care: every screen was built on it.

- A visually hidden element (`VisuallyHidden`, `visuallyHidden`) is absolutely positioned. Inside a box that scrolls sideways (`overflow-x: auto`), give the box `position: relative`, or the hidden element escapes the scroll and the whole page scrolls on a phone. See the knowledge page's `TableCard`.

## Copy and data

Long text and lists that a page shows (features, FAQs, steps) go in a `content.ts` next to the components, so you can change wording without touching layout.

## Tests

- Tests sit next to the code they test: `Team.test.tsx` beside `Team.tsx`, and `page.test.tsx` beside a `page.tsx`.
- Use plain `render` from `@testing-library/react`: the Vitest setup (`web/vitest.setup.ts`) wraps every render in the theme.
- Test what a person sees and does (roles, labels, text), not class names. When a test needs to check layout, read an attribute the styles also use, such as `data-side` on a chat message.
- jsdom is 1024px wide and applies media queries. Something hidden at that width (the chat side panels show from 1280px) has no accessible name, so find it with `getByLabelText`, not `getByRole(…, { name })`.
- On a very large page, prefer `getByText` and `getByLabelText` to `getByRole`: role queries inspect every element and can time out.
- Run them with `npm test` in `web/`. On Windows, run Vitest from PowerShell, not Git Bash.

## Checklist for a new component

1. Used by one route? Put it in that route's `_components/`. Used by two or more? Put it in `src/components/<feature>/`.
2. Create `Name.tsx` and `Name.styled.ts`.
3. Has logic? Add `useName.ts`. Has plain functions? Add `name.utils.ts`.
4. Add `Name.test.tsx`.
5. Export it from the folder's `index.ts`.
6. Before you open a pull request, run `npm test`, `npm run lint` and `npx tsc --noEmit`.
