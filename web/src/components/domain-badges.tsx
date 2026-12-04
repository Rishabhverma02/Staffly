import { Bot, Flame, Globe, Mail, MessageCircle, Snowflake, Sun } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/badge";
import { activeTemplate } from "@/lib/template";
import type { AgentName, Channel, Language, LeadScore, LeadStage } from "@/lib/types";

const channelMeta: Record<Channel, { label: string; Icon: typeof Mail }> = {
  whatsapp: { label: "WhatsApp", Icon: MessageCircle },
  email: { label: "Email", Icon: Mail },
  web: { label: "Web chat", Icon: Globe },
};

export function ChannelBadge({ channel, iconOnly }: { channel: Channel; iconOnly?: boolean }) {
  const { label, Icon } = channelMeta[channel];
  if (iconOnly) return <Icon aria-label={label} className="size-3.5 text-muted" />;
  return (
    <Badge>
      <Icon className="size-3" aria-hidden /> {label}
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
      <Bot className="size-3" aria-hidden /> {agentLabel[agent]}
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
      <Icon className="size-3" aria-hidden /> {label}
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
