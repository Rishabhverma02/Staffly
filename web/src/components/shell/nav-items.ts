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
  { href: "/", label: "Overview", Icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", Icon: Inbox },
  { href: "/leads", label: "Leads", Icon: Users },
  { href: "/visits", label: "Visits", Icon: CalendarDays },
  { href: "/approvals", label: "Approvals", Icon: ShieldCheck },
  { href: "/projects", label: "Projects", Icon: Building2 },
  { href: "/knowledge", label: "Knowledge base", Icon: BookOpen },
  { href: "/test-chat", label: "Test chat", Icon: MessageSquareText },
  { href: "/traces", label: "Agent traces", Icon: Activity },
  { href: "/evals", label: "Evals", Icon: FlaskConical },
  { href: "/settings", label: "Settings", Icon: Settings },
];
