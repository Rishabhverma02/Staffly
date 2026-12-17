import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { VisitsTabs } from "./VisitsTabs";

describe("VisitsTabs", () => {
  it("marks upcoming as the current tab by default", () => {
    render(<VisitsTabs past={false} />);
    expect(screen.getByRole("link", { name: "Upcoming" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Past" })).not.toHaveAttribute("aria-current");
  });

  it("links past visits through the URL", () => {
    render(<VisitsTabs past />);
    const pastTab = screen.getByRole("link", { name: "Past" });
    expect(pastTab).toHaveAttribute("href", "/dashboard/visits?when=past");
    expect(pastTab).toHaveAttribute("aria-current", "page");
  });
});
