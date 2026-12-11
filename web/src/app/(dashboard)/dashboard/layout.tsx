import { Suspense } from "react";
import { PendingBadge } from "@/components/shell/pending-badge";
import { MobileNav, Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar
        badges={{
          "/dashboard/approvals": (
            <Suspense fallback={null}>
              <PendingBadge />
            </Suspense>
          ),
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <MobileNav />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
