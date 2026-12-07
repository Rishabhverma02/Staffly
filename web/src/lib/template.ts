// An industry template holds everything that changes between industries: the qualification fields,
// the pipeline labels, and the lead sources. The core app stays industry-agnostic; only this changes.
// The industry is not chosen yet. Real estate is the demo template.

import type { LeadStage } from "./types";

export interface IndustryTemplate {
  id: string;
  name: string;
  qualificationFields: { key: string; label: string }[];
  stageLabels: Record<LeadStage, string>;
  bookingNoun: string; // "site visit", "counselling call", ...
  bookingsLabel: string; // overview tile, e.g. "Site visits booked"
  leadSources: string[]; // choices when adding a lead by hand
}

export const realEstateTemplate: IndustryTemplate = {
  id: "real-estate",
  name: "Real estate",
  qualificationFields: [
    { key: "budget", label: "Budget" },
    { key: "location", label: "Location" },
    { key: "config", label: "Configuration" },
    { key: "timeline", label: "Timeline" },
    { key: "purpose", label: "Purpose" },
  ],
  stageLabels: {
    new: "New",
    qualified: "Qualified",
    visit_booked: "Visit booked",
    negotiation: "Negotiation",
    won: "Won",
    lost: "Lost",
  },
  bookingNoun: "site visit",
  bookingsLabel: "Site visits booked",
  leadSources: ["Meta Lead Ad", "Portal email", "Website form", "Website chat", "Referral", "Walk-in", "Phone call"],
};

export const activeTemplate = realEstateTemplate;
