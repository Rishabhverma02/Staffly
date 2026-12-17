import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobileNav } from "./MobileNav";
import { isActive } from "./navItems";
import { Sidebar } from "./Sidebar";
import { ThemeToggle } from "./ThemeToggle";

let pathname = "/dashboard";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

describe("isActive", () => {
  it("marks Overview only on its own page", () => {
    expect(isActive("/dashboard", "/dashboard")).toBe(true);
    expect(isActive("/dashboard", "/dashboard/leads")).toBe(false);
  });

  it("keeps a section marked on its sub-pages", () => {
    expect(isActive("/dashboard/leads", "/dashboard/leads/42")).toBe(true);
  });
});

describe("Sidebar", () => {
  beforeEach(() => {
    pathname = "/dashboard/inbox/abc";
  });

  it("marks the current section", () => {
    render(<Sidebar />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Inbox" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
  });

  it("shows a badge after its nav item", () => {
    render(<Sidebar badges={{ "/dashboard/approvals": <span>3</span> }} />);
    expect(screen.getByRole("link", { name: /Approvals/ })).toHaveTextContent("3");
  });

  it("shows AI spend as a meter", () => {
    render(<Sidebar />);
    const meter = screen.getByRole("meter", { name: "AI spend against monthly cap" });
    expect(Number(meter.getAttribute("aria-valuenow"))).toBeGreaterThanOrEqual(0);
  });
});

describe("MobileNav", () => {
  it("marks the current section", () => {
    pathname = "/dashboard/settings";
    render(<MobileNav />);
    // CSS hides the bar on desktop widths and jsdom applies that, so find links by text, not role.
    expect(screen.getByText("Settings")).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Leads")).not.toHaveAttribute("aria-current");
  });
});

describe("ThemeToggle", () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    localStorage.clear();
  });

  it("switches to dark and back, remembering the choice", async () => {
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("staffly-theme")).toBe("dark");

    // The button follows <html data-theme> through a MutationObserver, which fires asynchronously.
    fireEvent.click(await screen.findByRole("button", { name: "Switch to light mode" }));
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
