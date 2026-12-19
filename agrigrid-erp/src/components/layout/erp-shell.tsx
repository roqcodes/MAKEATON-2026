"use client";

import * as React from "react";

import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { NavMenuSheet } from "@/components/layout/nav-menu-sheet";

export function ErpShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-background">
      <div className="flex min-h-0 flex-1 bg-background md:gap-px">
        <AppSidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
          <AppHeader />
          <main className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain bg-background">
            <div className="flex min-h-full min-w-0 flex-1 flex-col pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:min-h-0 md:pb-0">
              {children}
            </div>
          </main>
        </div>
      </div>
      <MobileBottomNav onOpenMenu={() => setMenuOpen(true)} />
      <NavMenuSheet open={menuOpen} onOpenChange={setMenuOpen} />
    </div>
  );
}