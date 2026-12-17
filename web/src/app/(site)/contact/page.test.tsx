import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { site } from "@/components/site";
import { renderWithTheme } from "@/test/renderWithTheme";
import ContactPage from "./page";

describe("contact page", () => {
  it("shows its title, the contact details and the form", () => {
    renderWithTheme(<ContactPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Contact");
    expect(screen.getAllByRole("link", { name: site.email }).length).toBeGreaterThan(0);
    expect(screen.getByText(site.operator)).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Try Staffly for your business" })).toBeInTheDocument();
  });
});
