import { Suspense, type ReactNode } from "react";
import { MobileNav, Sidebar, Topbar } from "@/components/shell";
import { PendingBadge } from "@/components/shell/PendingBadge";
import { Column, Frame, Main } from "./layout.styled";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Frame>
      <Sidebar
        badges={{
          "/dashboard/approvals": (
            <Suspense fallback={null}>
              <PendingBadge />
            </Suspense>
          ),
        }}
      />
      <Column>
        <Topbar />
        <MobileNav />
        <Main>{children}</Main>
      </Column>
    </Frame>
  );
}
