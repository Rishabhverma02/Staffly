import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AgentBadge, ChannelBadge, LanguageBadge, ScoreBadge, StageBadge } from ".";

describe("domain badges", () => {
  it("names a channel in words, or as a labelled icon", () => {
    const { rerender } = render(<ChannelBadge channel="whatsapp" />);
    expect(screen.getByText("WhatsApp")).toBeInTheDocument();
    rerender(<ChannelBadge channel="web" iconOnly />);
    expect(screen.getByRole("img", { name: "Web chat" })).toBeInTheDocument();
  });

  it("names languages, agents and scores", () => {
    render(
      <>
        <LanguageBadge language="hinglish" />
        <AgentBadge agent="scheduler" />
        <ScoreBadge score="hot" />
      </>,
    );
    expect(screen.getByText("Hinglish")).toBeInTheDocument();
    expect(screen.getByText("Scheduler")).toBeInTheDocument();
    expect(screen.getByText("Hot")).toBeInTheDocument();
  });

  it("uses the industry template's stage names", () => {
    render(<StageBadge stage="visit_booked" />);
    expect(screen.getByText("Visit booked")).toBeInTheDocument();
  });
});
