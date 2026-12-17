import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeMessage } from "@/test/fixtures";
import { MessageItem } from "./MessageItem";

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
