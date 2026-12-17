import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { niceMax } from "@/components/charts/line-chart";
import { ApiErrorNotice } from "@/components/ui";
import { apiErrorHint, loadOrError } from "@/lib/apiErrors";
import { ApiError } from "@/lib/api-client";
import { makeStats } from "@/test/fixtures";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const { OverviewNumbers, bookingRate } = await import("./overview-numbers");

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
    expect(bookingRate(empty)).toBe("—");
  });
});

describe("line chart scale", () => {
  it("never has a zero top, so an empty chart still draws", () => {
    expect(niceMax(0)).toBe(2);
    expect(niceMax(7)).toBe(8);
    expect(niceMax(41)).toBe(50);
  });
});

describe("API errors on a page", () => {
  it("tells a developer how to fix an unreachable API or unknown business", () => {
    expect(apiErrorHint(new ApiError(0, "down"))).toContain("uvicorn");
    expect(apiErrorHint(new ApiError(401, "Unknown business"))).toContain("STAFFLY_DEV_TENANT_ID");
    expect(apiErrorHint(new ApiError(500, "boom"))).toBeNull();
  });

  it("renders the message as an alert", () => {
    render(<ApiErrorNotice error={new ApiError(0, "Can't reach the Staffly API")} what="leads" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn't load leads");
    expect(screen.getByRole("alert")).toHaveTextContent("Can't reach the Staffly API");
  });

  it("returns API errors as values and rethrows anything else", async () => {
    await expect(loadOrError(async () => 5)).resolves.toBe(5);
    const error = new ApiError(404, "x");
    await expect(
      loadOrError(async () => {
        throw error;
      }),
    ).resolves.toBe(error);
    await expect(
      loadOrError(async () => {
        throw new Error("bug");
      }),
    ).rejects.toThrow("bug");
  });
});
