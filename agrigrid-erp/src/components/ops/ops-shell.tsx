"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { RefreshCw, Tractor } from "lucide-react";

import { opsNavigation } from "@/config/ops-navigation";
import { PathGuard } from "@/components/layout/path-guard";
import { Button } from "@/components/ui/button";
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
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);

  // Keep operator view synced with updates from ERP / mechanic
  React.useEffect(() => {
    const onFocus = () => router.refresh();
    window.addEventListener("focus", onFocus);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, 20000);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.clearInterval(interval);
    };
  }, [router]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 600);
  };

  return (
    <SessionProvider session={session}>
      <PathGuard>
        <div className="flex min-h-dvh w-full flex-col bg-background">
          <header className="sticky top-0 z-20 border-b border-border/60 bg-canvas/95 backdrop-blur-md">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-float">
                  <Tractor className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-base font-semibold tracking-tight">Operator portal</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {session?.displayName ?? "Operator"} · {session?.organizationName ?? "AgriGrid"}
                  </p>
                </div>
              </div>

              {/* Desktop / Web Top Navigation */}
              <nav className="hidden items-center gap-1 md:flex" aria-label="Operator navigation">
                {opsNavigation.map((tab) => {
                  const active = tab.match(pathname);
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <tab.icon className="size-4" strokeWidth={active ? 2.3 : 1.8} />
                      {tab.label}
                    </Link>
                  );
                })}
              </nav>

              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={handleManualRefresh}
                aria-label="Refresh jobs"
                title="Refresh latest updates"
              >
                <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
              </Button>
            </div>
          </header>

          <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-5 md:px-6 md:pb-10 md:pt-6">
            {children}
          </main>

          {/* Mobile Bottom Navigation */}
          <nav
            className="fixed inset-x-0 bottom-0 z-30 border-t border-border/60 bg-canvas/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md md:hidden"
            aria-label="Operator mobile navigation"
          >
            <div className="mx-auto grid max-w-lg grid-cols-4">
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
