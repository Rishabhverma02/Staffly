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
};

export const activeTemplate = realEstateTemplate;
