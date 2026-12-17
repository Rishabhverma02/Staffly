import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatTile } from "./StatTile";

describe("StatTile", () => {
  it("shows the label, value, change and note", () => {
    render(
      <StatTile
        label="Leads"
        value="21"
        delta={{ text: "+6", direction: "up", good: true, label: "vs yesterday" }}
        note="Today"
      />,
    );
    expect(screen.getByText("Leads").parentElement).toHaveTextContent("Leads21+6vs yesterdayToday");
  });
});
