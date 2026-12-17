import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { site } from "@/components/site";
import { renderWithTheme } from "@/test/renderWithTheme";
import { ContactForm } from "./ContactForm";
import { buildMailto } from "./contactForm.utils";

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
