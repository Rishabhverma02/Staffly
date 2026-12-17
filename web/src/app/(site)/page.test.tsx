import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { faqs } from "./_landing/content";
import HomePage from "./page";

// The home page is large, and role queries check every element, so these use text and labels to stay fast.
describe("home page", () => {
  it("has the sections the header links to, and opens the dashboard", () => {
    const { container } = render(<HomePage />);
    for (const id of ["features", "how-it-works", "faq"]) {
      expect(container.querySelector(`#${id}`)).not.toBeNull();
    }
    expect(container.querySelector("h1")).toHaveTextContent("Every new lead gets a reply in seconds");
    const buttons = screen.getAllByText("Open dashboard").map((el) => el.closest("a"));
    expect(buttons).toHaveLength(2);
    for (const link of buttons) expect(link).toHaveAttribute("href", "/dashboard");
  });

  it("shows every FAQ and the example chat", () => {
    const { container } = render(<HomePage />);
    expect(container.querySelectorAll("#faq details")).toHaveLength(faqs.length);
    expect(screen.getByLabelText(/example of a lead chat/i)).toHaveTextContent("Green Valley");
  });
});
