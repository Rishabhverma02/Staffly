import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FunnelBars } from "./FunnelBars";

const funnel = [
  { stage: "New leads", value: 100 },
  { stage: "Qualified", value: 60 },
  { stage: "Won", value: 0 },
];

describe("FunnelBars", () => {
  it("names each stage with its value and conversion", () => {
    render(<FunnelBars data={funnel} />);
    expect(screen.getByLabelText("New leads: 100")).toBeInTheDocument();
    expect(screen.getByLabelText("Qualified: 60, 60% of previous stage")).toBeInTheDocument();
    expect(screen.getByLabelText("Won: 0, 0% of previous stage")).toBeInTheDocument();
  });

  it("shows the conversion on focus and hides it on blur", () => {
    render(<FunnelBars data={funnel} />);
    const row = screen.getByLabelText(/^Qualified/);
    fireEvent.focus(row);
    expect(row).toHaveTextContent("60% of new leads");
    fireEvent.blur(row);
    expect(row).not.toHaveTextContent("of new leads");
  });

  it("copes with a funnel of zeros", () => {
    render(<FunnelBars data={funnel.map((f) => ({ ...f, value: 0 }))} />);
    expect(screen.getByLabelText("Qualified: 0")).toBeInTheDocument();
  });
});
