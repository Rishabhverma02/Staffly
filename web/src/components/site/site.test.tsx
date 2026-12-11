import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { faqs } from "@/app/(site)/_landing/content";
import { ContactForm } from "@/app/(site)/contact/_components/ContactForm";
import { buildMailto } from "@/app/(site)/contact/_components/mailto";
import ContactPage from "@/app/(site)/contact/page";
import DataDeletionPage from "@/app/(site)/data-deletion/page";
import HomePage from "@/app/(site)/page";
import PrivacyPage from "@/app/(site)/privacy/page";
import TermsPage from "@/app/(site)/terms/page";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { site } from "@/components/site/info";
import { renderWithTheme } from "@/components/site/render-with-theme";

describe("website header", () => {
  it("the Dashboard button opens the dashboard", () => {
    renderWithTheme(<Header />);
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/dashboard");
  });

  // The menu button and menu only show on small screens (a CSS media query jsdom ignores). Testing Library
  // gives hidden elements no accessible name, so they are found by label.
  it("the menu button opens and closes the mobile menu", () => {
    renderWithTheme(<Header />);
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

describe("home page", () => {
  it("has the sections the header links to, and opens the dashboard", () => {
    const { container } = renderWithTheme(<HomePage />);
    for (const id of ["features", "how-it-works", "faq"]) {
      expect(container.querySelector(`#${id}`)).not.toBeNull();
    }
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Every new lead gets a reply in seconds");
    const buttons = screen.getAllByRole("link", { name: "Open dashboard" });
    expect(buttons).toHaveLength(2);
    for (const link of buttons) expect(link).toHaveAttribute("href", "/dashboard");
  });

  it("shows every FAQ and the example chat", () => {
    const { container } = renderWithTheme(<HomePage />);
    expect(container.querySelectorAll("#faq details")).toHaveLength(faqs.length);
    expect(screen.getByRole("figure", { name: /example of a lead chat/i })).toHaveTextContent("Green Valley");
  });
});

describe("website footer", () => {
  it("links every page Meta asks for and names the operator", () => {
    renderWithTheme(<Footer />);
    const legal = within(screen.getByRole("navigation", { name: "Legal" }));
    expect(legal.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
    expect(legal.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/terms");
    expect(legal.getByRole("link", { name: "Data deletion" })).toHaveAttribute("href", "/data-deletion");
    expect(screen.getByText(new RegExp(`Operated by ${site.operator}`))).toBeInTheDocument();
  });
});

describe("website text pages", () => {
  it.each([
    ["Privacy Policy", PrivacyPage],
    ["Terms of Service", TermsPage],
    ["Data deletion", DataDeletionPage],
    ["Contact", ContactPage],
  ])("%s shows its title and the contact email", (title, Page) => {
    renderWithTheme(<Page />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(title);
    expect(screen.getAllByRole("link", { name: site.email }).length).toBeGreaterThan(0);
  });

  it.each([
    ["Privacy Policy", PrivacyPage],
    ["Terms of Service", TermsPage],
    ["Data deletion", DataDeletionPage],
  ])("%s lists every section in its contents, linked to it", (title, Page) => {
    const { container } = renderWithTheme(<Page />);
    const toc = within(screen.getByRole("navigation", { name: "On this page" }));
    const links = toc.getAllByRole("link");
    const headings = container.querySelectorAll("article h2");
    expect(links).toHaveLength(headings.length);
    links.forEach((link) => {
      const target = container.querySelector(link.getAttribute("href")!);
      expect(target).not.toBeNull();
      expect(target!.querySelector("h2")).toHaveTextContent(link.textContent!);
    });
    expect(screen.getByText(`Last updated: ${site.updated}`)).toBeInTheDocument();
    // The "other pages" list leaves out the page itself.
    const others = within(screen.getByRole("navigation", { name: "Other pages" }));
    expect(others.queryByRole("link", { name: title })).toBeNull();
  });
});

describe("contact form", () => {
  it("builds an email with the visitor's details", () => {
    const href = buildMailto("team@example.com", {
      name: "Asha",
      business: "Sharma Realty",
      city: "Indore",
      phone: "",
      message: "We get 200 enquiries a month & want help.",
    });
    const url = new URL(href);
    expect(url.protocol).toBe("mailto:");
    expect(url.pathname).toBe("team@example.com");
    expect(url.searchParams.get("subject")).toBe("Staffly early access: Sharma Realty");
    const body = url.searchParams.get("body")!;
    expect(body).toContain("We get 200 enquiries a month & want help.");
    expect(body).toContain("Business: Sharma Realty");
    expect(body).toContain("City: Indore");
    expect(body).not.toContain("Phone:"); // left empty
  });

  it("opens the email to us when submitted", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    renderWithTheme(<ContactForm onSend={onSend} />);
    await user.type(screen.getByLabelText("Your name"), "Asha");
    await user.type(screen.getByLabelText("Business name"), "Sharma Realty");
    await user.type(screen.getByLabelText("Message"), "Hello");
    await user.click(screen.getByRole("button", { name: /write the email/i }));

    expect(onSend).toHaveBeenCalledOnce();
    const url = new URL(onSend.mock.calls[0][0]);
    expect(url.pathname).toBe(site.email);
    expect(url.searchParams.get("body")).toContain("Name: Asha");
  });

  it("does not send without the required details", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    renderWithTheme(<ContactForm onSend={onSend} />);
    await user.click(screen.getByRole("button", { name: /write the email/i }));
    expect(onSend).not.toHaveBeenCalled();
  });
});
