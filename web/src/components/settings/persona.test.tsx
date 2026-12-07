import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Persona } from "@/lib/types";

const actions = vi.hoisted(() => ({ updatePersonaAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { PersonaForm, samplePhrase } = await import("./persona-form");

const priya: Persona = {
  name: "Priya",
  gender: "female",
  tone: "friendly",
  emojis: true,
};

beforeEach(() => vi.clearAllMocks());

describe("samplePhrase", () => {
  it("uses the right Hindi verb forms for the gender", () => {
    expect(samplePhrase(priya, "Sharma Realty")).toBe(
      "Hi! Main Priya, Sharma Realty se. Main details check karti hoon aur aapko batati hoon 🙂",
    );
    expect(
      samplePhrase(
        { name: "Rahul", gender: "male", tone: "professional", emojis: true },
        "Acme",
      ),
    ).toBe(
      "Namaste, main Rahul, Acme se. Main details check karta hoon aur aapko batata hoon.",
    );
  });
});

describe("PersonaForm", () => {
  it("shows the current persona and saves changes", async () => {
    actions.updatePersonaAction.mockResolvedValue({ ok: true });
    render(<PersonaForm persona={priya} business="Sharma Realty" />);

    const save = screen.getByRole("button", { name: "Save" });
    expect(save).toBeDisabled(); // nothing changed yet

    const name = screen.getByLabelText("Name customers see");
    await userEvent.clear(name);
    await userEvent.type(name, "Rahul");
    await userEvent.selectOptions(screen.getByLabelText("Speaks as"), "male");
    expect(screen.getByText(/Main details check karta hoon/)).toBeInTheDocument(); // the preview follows the form

    await userEvent.click(save);
    const form = actions.updatePersonaAction.mock.calls[0][1] as FormData;
    expect(Object.fromEntries(form)).toEqual({
      name: "Rahul",
      gender: "male",
      tone: "friendly",
      emojis: "on",
    });
  });

  it("shows the API's error", async () => {
    actions.updatePersonaAction.mockResolvedValue({
      ok: false,
      error: "Enter a name",
    });
    render(<PersonaForm persona={priya} business="Sharma Realty" />);
    await userEvent.click(screen.getByLabelText(/Occasional emoji/));
    await act(async () =>
      userEvent.click(screen.getByRole("button", { name: "Save" })),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a name");
  });

  it("says it never pretends to be human", () => {
    render(<PersonaForm persona={priya} business="Sharma Realty" />);
    expect(screen.getByText(/never claims to be human/)).toBeInTheDocument();
  });
});
