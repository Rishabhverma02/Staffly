import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Header } from "./Header";

describe("website header", () => {
  it("the Dashboard button opens the dashboard", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
  });

  // The menu button and menu only show on small screens (a CSS media query jsdom ignores). Testing Library
  // gives hidden elements no accessible name, so they are found by label.
  it("the menu button opens and closes the mobile menu", () => {
    render(<Header />);
    const button = screen.getByLabelText("Open menu");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByLabelText("Menu")).toBeNull();

    fireEvent.click(button);
    const menu = within(screen.getByLabelText("Menu"));
    expect(menu.getByText("Contact")).toHaveAttribute("href", "/contact");
    expect(screen.getByLabelText("Close menu")).toHaveAttribute("aria-expanded", "true");

    // Choosing a link closes the menu.
    fireEvent.click(menu.getByText("FAQ"));
    expect(screen.queryByLabelText("Menu")).toBeNull();
  });
});
