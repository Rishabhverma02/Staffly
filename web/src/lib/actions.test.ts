import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api-client";

// Server Actions call the API and then refresh the page. Both are replaced here.
const api = vi.hoisted(() => ({
  createLead: vi.fn(),
  updateLead: vi.fn(),
  sendReply: vi.fn(),
  updateConversation: vi.fn(),
  startTestChat: vi.fn(),
  sendTestMessage: vi.fn(),
  deleteTestChat: vi.fn(),
  updatePersona: vi.fn(),
  uploadDocument: vi.fn(),
  addTextDocument: vi.fn(),
  deleteDocument: vi.fn(),
  searchKnowledge: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
  deleteProject: vi.fn(),
  extractProjects: vi.fn(),
  updateBooking: vi.fn(),
  bookingAvailability: vi.fn(),
  updateVisitHours: vi.fn(),
  setWhatsApp: vi.fn(),
  connectCalendar: vi.fn(),
  disconnectCalendar: vi.fn(),
  answerApproval: vi.fn(),
  takeOverApproval: vi.fn(),
  dismissApproval: vi.fn(),
}));
const refresh = vi.hoisted(() => vi.fn());
// Next's redirect() navigates by throwing; the fake throws too, so code after it can't run.
const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`redirect:${url}`);
  }),
);
vi.mock("@/lib/api", () => ({ api }));
vi.mock("next/cache", () => ({ refresh }));
vi.mock("next/navigation", () => ({ redirect }));

const {
  addTextDocumentAction,
  deleteDocumentAction,
  searchKnowledgeAction,
  uploadDocumentAction,
  createLeadAction,
  deleteProjectAction,
  extractProjectsAction,
  markProjectReviewedAction,
  saveProjectAction,
  setProjectActiveAction,
  deleteTestChatAction,
  sendReplyAction,
  sendTestMessageAction,
  setConversationStatusAction,
  startTestChatAction,
  updateLeadStageAction,
  updatePersonaAction,
  loadAvailabilityAction,
  rescheduleVisitAction,
  setVisitStatusAction,
  updateVisitHoursAction,
  connectCalendarAction,
  disconnectCalendarAction,
  setWhatsAppAction,
} = await import("./actions");

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createLeadAction", () => {
  it("creates the lead with trimmed values and refreshes the page", async () => {
    api.createLead.mockResolvedValue({ id: "l1" });
    const result = await createLeadAction(
      null,
      form({
        name: " Rohan ",
        phone: "98765 43210",
        email: "",
        source: "Referral",
        score: "hot",
      }),
    );
    expect(result).toEqual({ ok: true });
    expect(api.createLead).toHaveBeenCalledWith({
      name: "Rohan",
      phone: "98765 43210",
      email: null,
      source: "Referral",
      score: "hot",
    });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("checks required fields before calling the API", async () => {
    expect(await createLeadAction(null, form({ phone: "9876543210" }))).toEqual(
      {
        ok: false,
        error: "Choose where the lead came from.",
      },
    );
    expect(
      await createLeadAction(null, form({ source: "Referral", name: "X" })),
    ).toEqual({
      ok: false,
      error: "Enter a phone number or an email.",
    });
    expect(api.createLead).not.toHaveBeenCalled();
  });

  it("ignores an unknown score instead of sending it", async () => {
    api.createLead.mockResolvedValue({});
    await createLeadAction(
      null,
      form({ phone: "9876543210", source: "Referral", score: "lukewarm" }),
    );
    expect(api.createLead.mock.calls[0][0].score).toBeUndefined();
  });

  it("returns the API's message and does not refresh when the API refuses", async () => {
    api.createLead.mockRejectedValue(
      new ApiError(409, "A lead with this phone number already exists"),
    );
    const result = await createLeadAction(
      null,
      form({ phone: "9876543210", source: "Referral" }),
    );
    expect(result).toEqual({
      ok: false,
      error: "A lead with this phone number already exists",
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("lets unexpected errors through to the error page", async () => {
    api.createLead.mockRejectedValue(new Error("bug"));
    await expect(
      createLeadAction(null, form({ phone: "9876543210", source: "Referral" })),
    ).rejects.toThrow("bug");
  });
});

describe("other actions", () => {
  it("changes a lead's stage", async () => {
    api.updateLead.mockResolvedValue({});
    expect(await updateLeadStageAction("l1", "won")).toEqual({ ok: true });
    expect(api.updateLead).toHaveBeenCalledWith("l1", { stage: "won" });
  });

  it("refuses an unknown stage or status (actions are public endpoints)", async () => {
    expect(await updateLeadStageAction("l1", "maybe" as never)).toMatchObject({
      ok: false,
    });
    expect(
      await setConversationStatusAction("c1", "sleeping" as never),
    ).toMatchObject({ ok: false });
    expect(api.updateLead).not.toHaveBeenCalled();
    expect(api.updateConversation).not.toHaveBeenCalled();
  });

  it("sends a reply, but not an empty one", async () => {
    api.sendReply.mockResolvedValue({});
    expect(
      await sendReplyAction("c1", null, form({ text: "   " })),
    ).toMatchObject({ ok: false });
    expect(
      await sendReplyAction("c1", null, form({ text: " Calling you now " })),
    ).toEqual({ ok: true });
    expect(api.sendReply).toHaveBeenCalledWith("c1", "Calling you now");
  });

  it("changes a conversation's status", async () => {
    api.updateConversation.mockResolvedValue({});
    expect(await setConversationStatusAction("c1", "human_handling")).toEqual({
      ok: true,
    });
    expect(api.updateConversation).toHaveBeenCalledWith("c1", {
      status: "human_handling",
    });
  });
});

describe("test chat actions", () => {
  it("starts a test chat and opens it", async () => {
    api.startTestChat.mockResolvedValue({ id: "c 9" });
    await expect(startTestChatAction()).rejects.toThrow(
      "redirect:/dashboard/test-chat?c=c%209",
    );
  });

  it("shows the API's message instead of opening a chat when starting fails", async () => {
    api.startTestChat.mockRejectedValue(new ApiError(503, "Database is down"));
    expect(await startTestChatAction()).toEqual({
      ok: false,
      error: "Database is down",
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("sends a test message, but not an empty one", async () => {
    api.sendTestMessage.mockResolvedValue({});
    expect(
      await sendTestMessageAction("c1", null, form({ text: "  " })),
    ).toMatchObject({ ok: false });
    expect(api.sendTestMessage).not.toHaveBeenCalled();
    expect(
      await sendTestMessageAction("c1", null, form({ text: " Price? " })),
    ).toEqual({ ok: true });
    expect(api.sendTestMessage).toHaveBeenCalledWith("c1", "Price?");
    expect(refresh).toHaveBeenCalled();
  });

  it("deletes a test chat and goes back to the list", async () => {
    api.deleteTestChat.mockResolvedValue(undefined);
    await expect(deleteTestChatAction("c1")).rejects.toThrow(
      "redirect:/dashboard/test-chat",
    );
    expect(api.deleteTestChat).toHaveBeenCalledWith("c1");

    api.deleteTestChat.mockRejectedValue(
      new ApiError(404, "Test chat not found"),
    );
    expect(await deleteTestChatAction("c1")).toEqual({
      ok: false,
      error: "Test chat not found",
    });
  });
});

describe("updatePersonaAction", () => {
  it("saves a trimmed name, the choices and the emoji checkbox", async () => {
    api.updatePersona.mockResolvedValue({});
    const result = await updatePersonaAction(
      null,
      form({ name: " Neha ", gender: "female", tone: "professional" }),
    );
    expect(result).toEqual({ ok: true });
    expect(api.updatePersona).toHaveBeenCalledWith({
      name: "Neha",
      gender: "female",
      tone: "professional",
      emojis: false,
    });
  });

  it("refuses a missing name or an unknown choice without calling the API", async () => {
    expect(
      await updatePersonaAction(
        null,
        form({ name: " ", gender: "female", tone: "friendly" }),
      ),
    ).toMatchObject({ ok: false });
    expect(
      await updatePersonaAction(
        null,
        form({ name: "Neha", gender: "robot", tone: "friendly" }),
      ),
    ).toMatchObject({ ok: false });
    expect(api.updatePersona).not.toHaveBeenCalled();
  });
});

describe("knowledge base", () => {
  it("uploads a chosen file and refreshes the page", async () => {
    api.uploadDocument.mockResolvedValue({ projectsFound: ["Green Meadows"] });
    const data = new FormData();
    const file = new File(["FAQ text"], "faq.txt", { type: "text/plain" });
    data.set("file", file);
    expect(await uploadDocumentAction(null, data)).toEqual({ ok: true, projectsFound: ["Green Meadows"] });
    expect(api.uploadDocument).toHaveBeenCalledWith(expect.objectContaining({ name: "faq.txt" }));
    expect(refresh).toHaveBeenCalled();
  });

  it("refuses no file or a file over 10 MB without calling the API", async () => {
    expect(await uploadDocumentAction(null, new FormData())).toEqual({ ok: false, error: "Choose a file first." });
    const big = new FormData();
    big.set("file", new File([new Uint8Array(10 * 1024 * 1024 + 1)], "huge.pdf"));
    expect(await uploadDocumentAction(null, big)).toEqual({ ok: false, error: "The file is larger than 10 MB." });
    expect(api.uploadDocument).not.toHaveBeenCalled();
  });

  it("shows the API's reason when a file can't be used", async () => {
    api.uploadDocument.mockRejectedValue(new ApiError(422, ".xlsx isn't supported yet."));
    const data = new FormData();
    data.set("file", new File(["x"], "prices.xlsx"));
    expect(await uploadDocumentAction(null, data)).toEqual({ ok: false, error: ".xlsx isn't supported yet." });
    expect(refresh).not.toHaveBeenCalled();
  });

  it("adds text only with a title and some text", async () => {
    api.addTextDocument.mockResolvedValue({});
    expect(await addTextDocumentAction(null, form({ name: " FAQ ", text: " Q: Loan? " }))).toEqual({ ok: true });
    expect(api.addTextDocument).toHaveBeenCalledWith({ name: "FAQ", text: "Q: Loan?" });
    expect(await addTextDocumentAction(null, form({ name: "", text: "x" }))).toMatchObject({ ok: false });
    expect(await addTextDocumentAction(null, form({ name: "FAQ", text: " " }))).toMatchObject({ ok: false });
    expect(api.addTextDocument).toHaveBeenCalledTimes(1);
  });

  it("deletes a document", async () => {
    api.deleteDocument.mockResolvedValue(undefined);
    expect(await deleteDocumentAction("d1")).toEqual({ ok: true });
    expect(api.deleteDocument).toHaveBeenCalledWith("d1");
  });

  it("searches without refreshing the page", async () => {
    const result = { passages: [], detail: "Nothing relevant in 1 document · keywords" };
    api.searchKnowledge.mockResolvedValue(result);
    expect(await searchKnowledgeAction(null, form({ query: " parking? " }))).toEqual({ ok: true, result });
    expect(api.searchKnowledge).toHaveBeenCalledWith("parking?");
    expect(refresh).not.toHaveBeenCalled();
    expect(await searchKnowledgeAction(null, form({ query: "" }))).toEqual({ ok: false, error: "Type a question first." });
  });
});

describe("projects", () => {
  const draft = {
    name: " Green Meadows ",
    city: "Pune",
    locality: "Baner",
    status: "under_construction" as const,
    possession: "",
    configurations: [{ label: "2 BHK", carpetSqft: "650", priceMinLakh: "45", priceMaxLakh: "52" }],
    highlights: "Near IT park\n\n- Clubhouse",
    investmentPoints: "",
  };

  it("adds a project with prices turned from lakh into rupees", async () => {
    api.createProject.mockResolvedValue({});
    expect(await saveProjectAction(null, draft)).toEqual({ ok: true });
    expect(api.createProject).toHaveBeenCalledWith({
      name: "Green Meadows",
      city: "Pune",
      locality: "Baner",
      status: "under_construction",
      possession: null,
      configurations: [{ label: "2 BHK", carpetSqft: 650, priceMinInr: 4_500_000, priceMaxInr: 5_200_000 }],
      highlights: ["Near IT park", "Clubhouse"],
      investmentPoints: [],
    });
    expect(refresh).toHaveBeenCalled();
  });

  it("saves changes to a project, and checks what was typed first", async () => {
    api.updateProject.mockResolvedValue({});
    expect(await saveProjectAction("p1", draft)).toEqual({ ok: true });
    expect(api.updateProject).toHaveBeenCalledWith("p1", expect.objectContaining({ name: "Green Meadows" }));
    expect(await saveProjectAction("p1", { ...draft, city: " " })).toEqual({
      ok: false,
      error: "Which city is the project in?",
    });
    expect(api.updateProject).toHaveBeenCalledTimes(1);
  });

  it("switches suggesting on and off, marks as reviewed and removes", async () => {
    api.updateProject.mockResolvedValue({});
    api.deleteProject.mockResolvedValue(undefined);
    await setProjectActiveAction("p1", false);
    await markProjectReviewedAction("p1");
    await deleteProjectAction("p1");
    expect(api.updateProject).toHaveBeenNthCalledWith(1, "p1", { isActive: false });
    expect(api.updateProject).toHaveBeenNthCalledWith(2, "p1", { needsReview: false });
    expect(api.deleteProject).toHaveBeenCalledWith("p1");
  });

  it("finds projects in documents, or says why it couldn't", async () => {
    const result = { created: ["Green Meadows"], updated: [], unchanged: [], detail: "Found 1 new project." };
    api.extractProjects.mockResolvedValue(result);
    expect(await extractProjectsAction()).toEqual({ ok: true, result });
    api.extractProjects.mockRejectedValue(new ApiError(503, "The AI isn't set up."));
    expect(await extractProjectsAction()).toEqual({ ok: false, error: "The AI isn't set up." });
  });
});

describe("visits", () => {
  it("moves a visit, telling the customer only when asked", async () => {
    api.updateBooking.mockResolvedValue({});
    expect(await rescheduleVisitAction("b1", "2026-12-13 11:00", true)).toEqual({ ok: true });
    expect(api.updateBooking).toHaveBeenCalledWith("b1", { slot: "2026-12-13 11:00", notifyCustomer: true });
    expect(refresh).toHaveBeenCalled();
    expect(await rescheduleVisitAction("b1", "", true)).toEqual({ ok: false, error: "Choose a new time." });
    expect(api.updateBooking).toHaveBeenCalledTimes(1);
  });

  it("cancels or marks a visit, and shows the API's reason when it can't", async () => {
    api.updateBooking.mockResolvedValue({});
    await setVisitStatusAction("b1", "done");
    await setVisitStatusAction("b1", "cancelled", true);
    expect(api.updateBooking).toHaveBeenNthCalledWith(1, "b1", { status: "done", notifyCustomer: false });
    expect(api.updateBooking).toHaveBeenNthCalledWith(2, "b1", { status: "cancelled", notifyCustomer: true });
    api.updateBooking.mockRejectedValue(new ApiError(409, "Sat 13 Dec, 11:00 am is no longer free."));
    expect(await rescheduleVisitAction("b1", "2026-12-13 11:00", false)).toEqual({
      ok: false,
      error: "Sat 13 Dec, 11:00 am is no longer free.",
    });
  });

  it("loads free slots without refreshing the page", async () => {
    const availability = { hours: "every day, 10:00–19:00", slots: [{ slot: "2026-12-09 10:00", label: "Wed 9 Dec, 10:00 am" }] };
    api.bookingAvailability.mockResolvedValue(availability);
    expect(await loadAvailabilityAction()).toEqual({ ok: true, availability });
    expect(refresh).not.toHaveBeenCalled();
    api.bookingAvailability.mockRejectedValue(new ApiError(500, "Something went wrong."));
    expect(await loadAvailabilityAction()).toEqual({ ok: false, error: "Something went wrong." });
  });

  it("saves visit hours, but not with no days", async () => {
    const hours = {
      days: [0, 1, 2, 3, 4, 5],
      start: "10:00",
      end: "18:00",
      slotMinutes: 60,
      visitsPerSlot: 2,
      noticeHours: 2,
      daysAhead: 14,
      timezone: "Asia/Kolkata",
    };
    api.updateVisitHours.mockResolvedValue(hours);
    expect(await updateVisitHoursAction(hours)).toEqual({ ok: true });
    expect(api.updateVisitHours).toHaveBeenCalledWith(hours);
    expect(await updateVisitHoursAction({ ...hours, days: [] })).toEqual({ ok: false, error: "Choose at least one day." });
    expect(api.updateVisitHours).toHaveBeenCalledTimes(1);
  });
});

describe("Google Calendar", () => {
  it("sends the owner to Google's sign-in", async () => {
    api.connectCalendar.mockResolvedValue({ url: "https://accounts.google.com/o/oauth2/v2/auth?state=s" });
    await expect(connectCalendarAction()).rejects.toThrow("redirect:https://accounts.google.com/o/oauth2/v2/auth?state=s");
  });

  it("never redirects anywhere but Google, and shows the API's reason", async () => {
    api.connectCalendar.mockResolvedValue({ url: "https://evil.example/login" });
    expect(await connectCalendarAction()).toEqual({ ok: false, error: "Unexpected sign-in address." });
    api.connectCalendar.mockRejectedValue(new ApiError(503, "Google Calendar isn't set up"));
    expect(await connectCalendarAction()).toEqual({ ok: false, error: "Google Calendar isn't set up" });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("disconnects", async () => {
    api.disconnectCalendar.mockResolvedValue(undefined);
    expect(await disconnectCalendarAction()).toEqual({ ok: true });
    expect(refresh).toHaveBeenCalled();
  });
});

const { answerAction, dismissAction, takeOverAction } = await import("./actions");

describe("approvals", () => {
  const form = (entries: Record<string, string>) => {
    const data = new FormData();
    for (const [k, v] of Object.entries(entries)) data.set(k, v);
    return data;
  };

  it("sends the team's answer, and needs one", async () => {
    expect(await answerAction("a1", null, form({ answer: "  " }))).toEqual({ ok: false, error: "Write your answer first." });
    api.answerApproval.mockResolvedValue({});
    expect(await answerAction("a1", null, form({ answer: " 10% off for the first 10 buyers " }))).toEqual({ ok: true });
    expect(api.answerApproval).toHaveBeenCalledWith("a1", "10% off for the first 10 buyers");
    expect(api.answerApproval).toHaveBeenCalledTimes(1);
    api.answerApproval.mockRejectedValue(new ApiError(409, "This question was already dealt with"));
    expect(await answerAction("a1", null, form({ answer: "Hi" }))).toEqual({
      ok: false,
      error: "This question was already dealt with",
    });
  });

  it("dismisses", async () => {
    api.dismissApproval.mockResolvedValue({});
    expect(await dismissAction("a1")).toEqual({ ok: true });
    expect(api.dismissApproval).toHaveBeenCalledWith("a1");
  });

  it("takes over and opens the chat", async () => {
    api.takeOverApproval.mockResolvedValue({ id: "a1", conversationId: "c 1", isTest: false });
    await expect(takeOverAction("a1")).rejects.toThrow("redirect:/dashboard/inbox?c=c%201");
    api.takeOverApproval.mockResolvedValue({ id: "a2", conversationId: "t1", isTest: true });
    await expect(takeOverAction("a2")).rejects.toThrow("redirect:/dashboard/test-chat?c=t1");
    api.takeOverApproval.mockRejectedValue(new ApiError(409, "This question was already dealt with"));
    expect(await takeOverAction("a1")).toEqual({ ok: false, error: "This question was already dealt with" });
  });
});

describe("setWhatsAppAction", () => {
  it("saves a Phone number ID, refuses a phone number, and disconnects when empty", async () => {
    api.setWhatsApp.mockResolvedValue({});
    expect(await setWhatsAppAction(null, form({ phoneNumberId: " 106540352242922 " }))).toEqual({ ok: true });
    expect(api.setWhatsApp).toHaveBeenLastCalledWith("106540352242922");
    expect(await setWhatsAppAction(null, form({ phoneNumberId: "+91 98765" }))).toEqual({
      ok: false,
      error: "The Phone number ID is a long number, for example 106540352242922.",
    });
    await setWhatsAppAction(null, form({ phoneNumberId: "" }));
    expect(api.setWhatsApp).toHaveBeenLastCalledWith(null);
    expect(api.setWhatsApp).toHaveBeenCalledTimes(2);
  });
});
