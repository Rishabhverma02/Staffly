import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { site } from "@/components/site";
import { renderWithTheme } from "@/test/renderWithTheme";
import DataDeletionPage from "../data-deletion/page";
import PrivacyPage from "../privacy/page";
import TermsPage from "../terms/page";

const pages = [
  ["Privacy Policy", PrivacyPage],
  ["Terms of Service", TermsPage],
  ["Data deletion", DataDeletionPage],
] as const;

describe("policy pages", () => {
  it.each(pages)("%s shows its title, date and the contact email", (title, Page) => {
    renderWithTheme(<Page />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(title);
    expect(screen.getByText(`Last updated: ${site.updated}`)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: site.email }).length).toBeGreaterThan(0);
  });

  it.each(pages)("%s lists every section in its contents, linked to it", (title, Page) => {
    const { container } = renderWithTheme(<Page />);
    const toc = within(screen.getByRole("navigation", { name: "On this page" }));
    const links = toc.getAllByRole("link");
    expect(links).toHaveLength(container.querySelectorAll("article h2").length);
    for (const link of links) {
      const target = container.querySelector(link.getAttribute("href")!);
      expect(target?.querySelector("h2")).toHaveTextContent(link.textContent!);
    }
    // The "Other pages" list leaves out the page itself.
    const others = within(screen.getByRole("navigation", { name: "Other pages" }));
    expect(others.queryByRole("link", { name: title })).toBeNull();
  });
});
