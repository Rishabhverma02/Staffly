import { Tab, TabBar } from "./VisitsTabs.styled";

/** Upcoming or past visits; the choice lives in the URL (?when=past). */
export function VisitsTabs({ past }: { past: boolean }) {
  return (
    <TabBar aria-label="Which visits">
      <Tab href="/dashboard/visits" aria-current={!past ? "page" : undefined}>
        Upcoming
      </Tab>
      <Tab href="/dashboard/visits?when=past" aria-current={past ? "page" : undefined}>
        Past
      </Tab>
    </TabBar>
  );
}
