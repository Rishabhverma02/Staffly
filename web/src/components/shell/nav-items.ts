import {
  Activity,
  BookOpen,
  Building2,
  CalendarDays,
  FlaskConical,
  Inbox,
  LayoutDashboard,
  MessageSquareText,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";

export const navItems = [
  { href: "/dashboard", label: "Overview", Icon: LayoutDashboard },
  { href: "/dashboard/inbox", label: "Inbox", Icon: Inbox },
  { href: "/dashboard/leads", label: "Leads", Icon: Users },
  { href: "/dashboard/visits", label: "Visits", Icon: CalendarDays },
  { href: "/dashboard/approvals", label: "Approvals", Icon: ShieldCheck },
  { href: "/dashboard/projects", label: "Projects", Icon: Building2 },
  { href: "/dashboard/knowledge", label: "Knowledge base", Icon: BookOpen },
  { href: "/dashboard/test-chat", label: "Test chat", Icon: MessageSquareText },
  { href: "/dashboard/traces", label: "Agent traces", Icon: Activity },
  { href: "/dashboard/evals", label: "Evals", Icon: FlaskConical },
  { href: "/dashboard/settings", label: "Settings", Icon: Settings },
];
