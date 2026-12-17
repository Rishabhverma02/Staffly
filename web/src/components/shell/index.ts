// The dashboard frame: navigation and top bar. Import from "@/components/shell".
// PendingBadge is left out on purpose: it loads data with the server-only API client, so listing it here
// would break any client component that imports this file. Import it from "@/components/shell/PendingBadge".
export { MobileNav } from "./MobileNav";
export { navItems } from "./navItems";
export { Sidebar } from "./Sidebar";
export { ThemeToggle } from "./ThemeToggle";
export { Topbar } from "./Topbar";
