import { describe, expect, it } from "vitest";
import { chatHref, decisionMeta, kindMeta } from "./approvals.utils";

describe("chatHref", () => {
  it("opens test chats in Test chat and real ones in the inbox", () => {
    expect(chatHref({ isTest: true, conversationId: "c1" })).toBe("/dashboard/test-chat?c=c1");
    expect(chatHref({ isTest: false, conversationId: "c2" })).toBe("/dashboard/inbox?c=c2");
  });
});

describe("approval labels", () => {
  it("names every kind and decision", () => {
    expect(kindMeta.discount.label).toBe("Discount");
    expect(kindMeta.every_reply.example).toBe(""); // no example answer for old history
    expect(decisionMeta.dismissed).toEqual({ label: "No answer needed", tone: "neutral" });
  });
});
