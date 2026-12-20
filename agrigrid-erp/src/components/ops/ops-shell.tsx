"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Tractor } from "lucide-react";

import { opsNavigation } from "@/config/ops-navigation";
import { PathGuard } from "@/components/layout/path-guard";
import { SessionProvider } from "@/features/session/session-context";
import type { StaffSession } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

export function OpsShell({
  session,
  children,
}: {
  session: StaffSession | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <SessionProvider session={session}>
      <PathGuard>
        <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-background">
          <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-border/60 bg-canvas/95 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-float">
              <Tractor className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-display text-base font-semibold tracking-tight">Field app</p>
              <p className="truncate text-xs text-muted-foreground">
                {session?.displayName ?? "Operator"} · {session?.organizationName ?? "AgriGrid"}
              </p>
            </div>
          </header>
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4">
            {children}
          </main>
          <nav
            className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-lg border-t border-border/60 bg-canvas/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md"
            aria-label="Operator navigation"
          >
            <div className="grid grid-cols-4">
              {opsNavigation.map((tab) => {
                const active = tab.match(pathname);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={cn(
                      "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    <tab.icon className="size-5" strokeWidth={active ? 2.4 : 1.8} />
                    {tab.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>
      </PathGuard>
    </SessionProvider>
  );
}
