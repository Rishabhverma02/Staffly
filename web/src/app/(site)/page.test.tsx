import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { faqs } from "./_landing/content";
import HomePage from "./page";

describe("home page", () => {
  it("has the sections the header links to, and opens the dashboard", () => {
    const { container } = render(<HomePage />);
    for (const id of ["features", "how-it-works", "faq"]) {
      expect(container.querySelector(`#${id}`)).not.toBeNull();
    }
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Every new lead gets a reply in seconds");
    const buttons = screen.getAllByRole("link", { name: "Open dashboard" });
    expect(buttons).toHaveLength(2);
    for (const link of buttons) expect(link).toHaveAttribute("href", "/dashboard");
  });

  it("shows every FAQ and the example chat", () => {
    const { container } = render(<HomePage />);
    expect(container.querySelectorAll("#faq details")).toHaveLength(faqs.length);
    expect(screen.getByRole("figure", { name: /example of a lead chat/i })).toHaveTextContent("Green Valley");
  });
});
