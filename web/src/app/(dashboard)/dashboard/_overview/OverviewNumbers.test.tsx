import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeStats } from "@/test/fixtures";
import { NumbersSkeleton } from "./NumbersSkeleton";
import { OverviewNumbers } from "./OverviewNumbers";

describe("OverviewNumbers", () => {
  it("shows the key numbers from the API", () => {
    render(<OverviewNumbers stats={makeStats()} />);
    const tiles = screen.getByRole("region", { name: "Key numbers" });
    expect(tiles).toHaveTextContent("New leads today21");
    expect(tiles).toHaveTextContent("−36%vs yesterday");
    expect(tiles).toHaveTextContent("Median first reply18s");
    expect(tiles).toHaveTextContent("Leads qualified60%");
    expect(tiles).toHaveTextContent("Site visits booked23");
  });

  it("labels the funnel with the template's stage names", () => {
    render(<OverviewNumbers stats={makeStats()} />);
    expect(screen.getByLabelText("New leads: 100")).toBeInTheDocument();
    expect(screen.getByLabelText("Visit booked: 23, 38% of previous stage")).toBeInTheDocument();
    expect(screen.getByText("23%")).toBeInTheDocument();
  });

  it("links to chats waiting for a person, only when there are some", () => {
    const { rerender } = render(<OverviewNumbers stats={makeStats({ needsHuman: 1 })} />);
    expect(screen.getByRole("link", { name: /1 chat is waiting/ })).toHaveAttribute(
      "href",
      "/dashboard/inbox?status=needs_human",
    );
    rerender(<OverviewNumbers stats={makeStats({ needsHuman: 3 })} />);
    expect(screen.getByRole("link", { name: /3 chats are waiting/ })).toBeInTheDocument();
    rerender(<OverviewNumbers stats={makeStats({ needsHuman: 0 })} />);
    expect(screen.queryByRole("link", { name: /waiting/ })).not.toBeInTheDocument();
  });

  it("handles a brand-new business with no data", () => {
    const empty = makeStats({
      newLeadsToday: 0,
      newLeadsYesterday: 0,
      leadsLast30Days: 0,
      medianFirstReplySeconds: null,
      qualifiedRate: null,
      visitsBooked: 0,
      needsHuman: 0,
      funnel: makeStats().funnel.map((f) => ({ ...f, value: 0 })),
    });
    render(<OverviewNumbers stats={empty} />);
    expect(screen.getByText("None yesterday")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
  });
});

describe("NumbersSkeleton", () => {
  it("tells screen readers the overview is loading", () => {
    render(<NumbersSkeleton />);
    expect(screen.getByRole("status", { name: "Loading overview" })).toBeInTheDocument();
  });
});
