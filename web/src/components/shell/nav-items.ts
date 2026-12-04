import {
  Activity,
  BookOpen,
  FlaskConical,
  Inbox,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { approvals, conversations } from "@/lib/mock-data";

export const navItems = [
  { href: "/", label: "Overview", Icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", Icon: Inbox, count: conversations.reduce((n, c) => n + c.unread, 0) },
  { href: "/leads", label: "Leads", Icon: Users },
  { href: "/approvals", label: "Approvals", Icon: ShieldCheck, count: approvals.filter((a) => a.status === "pending").length },
  { href: "/knowledge", label: "Knowledge base", Icon: BookOpen },
  { href: "/traces", label: "Agent traces", Icon: Activity },
  { href: "/evals", label: "Evals", Icon: FlaskConical },
  { href: "/settings", label: "Settings", Icon: Settings },
];
