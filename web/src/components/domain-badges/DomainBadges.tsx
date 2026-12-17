import { Bot, Flame, Globe, Mail, MessageCircle, Snowflake, Sun } from "lucide-react";
import { Badge, type Tone } from "@/components/ui";
import { activeTemplate } from "@/lib/template";
import type { AgentName, Channel, Language, LeadScore, LeadStage, RunStatus } from "@/lib/types";
import { ChannelIcon } from "./DomainBadges.styled";

// Labels for the business's own words: channels, languages, agents, lead scores, stages and AI runs.
// No "use client": these render on the server or the client, wherever they are used.

const channelMeta: Record<Channel, { label: string; Icon: typeof Mail }> = {
  whatsapp: { label: "WhatsApp", Icon: MessageCircle },
  email: { label: "Email", Icon: Mail },
  web: { label: "Web chat", Icon: Globe },
};

export function ChannelBadge({ channel, iconOnly }: { channel: Channel; iconOnly?: boolean }) {
  const { label, Icon } = channelMeta[channel];
  if (iconOnly)
    return (
      <ChannelIcon role="img" aria-label={label}>
        <Icon aria-hidden />
      </ChannelIcon>
    );
  return (
    <Badge>
      <Icon aria-hidden /> {label}
    </Badge>
  );
}

const languageLabel: Record<Language, string> = { en: "English", hi: "Hindi", hinglish: "Hinglish" };

export function LanguageBadge({ language }: { language: Language }) {
  return <Badge>{languageLabel[language]}</Badge>;
}

const agentLabel: Record<AgentName, string> = {
  router: "Router",
  sales: "Sales agent",
  support: "Support agent",
  scheduler: "Scheduler",
};

export function AgentBadge({ agent }: { agent: AgentName }) {
  return (
    <Badge tone="accent">
      <Bot aria-hidden /> {agentLabel[agent]}
    </Badge>
  );
}

const scoreMeta: Record<LeadScore, { label: string; tone: Tone; Icon: typeof Flame }> = {
  hot: { label: "Hot", tone: "critical", Icon: Flame },
  warm: { label: "Warm", tone: "warning", Icon: Sun },
  cold: { label: "Cold", tone: "neutral", Icon: Snowflake },
};

export function ScoreBadge({ score }: { score: LeadScore }) {
  const { label, tone, Icon } = scoreMeta[score];
  return (
    <Badge tone={tone}>
      <Icon aria-hidden /> {label}
    </Badge>
  );
}

const stageTone: Record<LeadStage, Tone> = {
  new: "neutral",
  qualified: "accent",
  visit_booked: "accent",
  negotiation: "warning",
  won: "good",
  lost: "neutral",
};

export function StageBadge({ stage }: { stage: LeadStage }) {
  return <Badge tone={stageTone[stage]}>{activeTemplate.stageLabels[stage]}</Badge>;
}

export const runStatusMeta: Record<RunStatus, { label: string; tone: Tone }> = {
  ok: { label: "Replied", tone: "good" },
  blocked: { label: "Blocked", tone: "warning" },
  skipped: { label: "AI paused", tone: "neutral" },
  error: { label: "Failed", tone: "critical" },
};

/** How one AI run ended: replied, blocked by a guardrail, skipped because a person has the chat, or failed. */
export function RunStatusBadge({ status }: { status: RunStatus }) {
  const { label, tone } = runStatusMeta[status];
  return <Badge tone={tone}>{label}</Badge>;
}
