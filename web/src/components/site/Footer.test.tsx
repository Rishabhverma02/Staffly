import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Footer } from "./Footer";
import { site } from "./siteInfo";

describe("website footer", () => {
  it("links every page Meta asks for and names the operator", () => {
    render(<Footer />);
    const legal = within(screen.getByRole("navigation", { name: "Legal" }));
    expect(legal.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
    expect(legal.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/terms");
    expect(legal.getByRole("link", { name: "Data deletion" })).toHaveAttribute("href", "/data-deletion");
    expect(screen.getByText(new RegExp(`Operated by ${site.operator}`))).toBeInTheDocument();
  });
});
