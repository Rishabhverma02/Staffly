import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeMessage } from "@/test/fixtures";
import type { WhatsAppSettings } from "@/lib/types";

const actions = vi.hoisted(() => ({ setWhatsAppAction: vi.fn(), sendReplyAction: vi.fn() }));
vi.mock("@/lib/actions", () => actions);

const { WhatsAppConnection } = await import("./whatsapp-connection");
const { MessageItem } = await import("@/components/inbox/inbox-view");

const notSetUp: WhatsAppSettings = {
  phoneNumberId: null,
  accessTokenSet: false,
  appSecretSet: false,
  connected: false,
  webhookPath: "/webhooks/whatsapp",
};

beforeEach(() => vi.clearAllMocks());

describe("WhatsAppConnection", () => {
  it("says what's missing and how Meta reaches the webhook", () => {
    render(<WhatsAppConnection settings={notSetUp} />);
    expect(screen.getByText("Not connected")).toBeInTheDocument();
    expect(screen.getByText("WHATSAPP_ACCESS_TOKEN")).toBeInTheDocument();
    expect(screen.getByText(/\/webhooks\/whatsapp/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("saves the Phone number ID", async () => {
    actions.setWhatsAppAction.mockResolvedValue({ ok: true });
    render(<WhatsAppConnection settings={{ ...notSetUp, accessTokenSet: true }} />);
    await userEvent.type(screen.getByLabelText("Phone number ID"), "106540352242922");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((actions.setWhatsAppAction.mock.calls[0][1] as FormData).get("phoneNumberId")).toBe("106540352242922");
    expect(await screen.findByRole("status")).toHaveTextContent("Saved.");
  });

  it("shows when it's connected, and asks for the app secret", () => {
    render(
      <WhatsAppConnection settings={{ ...notSetUp, phoneNumberId: "106540352242922", accessTokenSet: true, connected: true }} />,
    );
    expect(screen.getByText("Connected")).toBeInTheDocument();
    expect(screen.getByText("WHATSAPP_APP_SECRET")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Disconnect" })).toBeInTheDocument();
  });
});

describe("MessageItem on WhatsApp", () => {
  it("shows whether a reply was delivered, and why not", () => {
    const { rerender } = render(
      <ol>
        <MessageItem message={makeMessage({ role: "agent", deliveryStatus: "read" })} />
      </ol>,
    );
    expect(screen.getByText("Read ✓✓")).toBeInTheDocument();
    const why = "Not sent: WhatsApp only allows replies within 24 hours of the customer's last message.";
    rerender(
      <ol>
        <MessageItem message={makeMessage({ role: "human", deliveryStatus: "failed", deliveryError: why })} />
      </ol>,
    );
    expect(screen.getByRole("note")).toHaveTextContent(why);
  });
});
