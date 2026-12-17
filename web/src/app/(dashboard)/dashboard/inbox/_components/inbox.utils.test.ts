import { describe, expect, it } from "vitest";
import { makeMessage } from "@/test/fixtures";
import { inboxHref, parseFilter, preview } from "./inbox.utils";

describe("inbox helpers", () => {
  it("builds inbox links", () => {
    expect(inboxHref("all")).toBe("/dashboard/inbox");
    expect(inboxHref("all", "c1")).toBe("/dashboard/inbox?c=c1");
    expect(inboxHref("closed", "c1")).toBe("/dashboard/inbox?status=closed&c=c1");
  });

  it("reads the filter from the URL, falling back to all", () => {
    expect(parseFilter("needs_human")).toBe("needs_human");
    expect(parseFilter("nonsense")).toBe("all");
    expect(parseFilter(undefined)).toBe("all");
    expect(parseFilter(["closed"])).toBe("all");
  });

  it("previews the last message with who sent it", () => {
    expect(preview(null)).toBe("No messages yet");
    expect(preview(makeMessage({ text: "hi" }))).toBe("hi");
    expect(preview(makeMessage({ role: "agent", text: "hello" }))).toBe("AI: hello");
    expect(preview(makeMessage({ role: "human", text: "hey" }))).toBe("You: hey");
  });
});
