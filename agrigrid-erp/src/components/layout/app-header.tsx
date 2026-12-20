"use client";

import * as React from "react";
import { Bell, RefreshCw, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { CommandPalette } from "@/components/layout/command-palette";
import { UserMenu } from "@/components/layout/user-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { siteConfig } from "@/config/site";
import { useWorkspace } from "@/features/workspace/workspace-context";
import type { FleetNotification } from "@/lib/domain/fleet";
import { markNotificationReadRecord } from "@/lib/server/workspace-mutate";

function useLiveClock() {
  const [label, setLabel] = React.useState("");
  React.useEffect(() => {
    const tick = () => {
      const fmt = new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: siteConfig.defaultOrg.timezone,
      });
      setLabel(fmt.format(new Date()));
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return label;
}

function formatNotificationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: siteConfig.defaultOrg.timezone,
  }).format(date);
}

function HeaderNotifications() {
  const initial = useWorkspace().fleet.notifications;
  const [notifications, setNotifications] = React.useState(initial);
  React.useEffect(() => setNotifications(initial), [initial]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n)),
    );
    void markNotificationReadRecord(notificationId);
  };

  const markAllRead = () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    void Promise.all(unread.map((n) => markNotificationReadRecord(n.id)));
  };

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="ghost" size="icon-sm" className="relative shrink-0" aria-label="Notifications" />
        }
      >
        <Bell className="size-4" />
        {unreadCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-1.5rem)] p-0">
        <div className="flex items-center justify-between border-b border-border/60 px-3 py-2.5">
          <p className="text-sm font-semibold">Notifications</p>
          {unreadCount > 0 ? (
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={markAllRead}>
              Mark all read
            </Button>
          ) : null}
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {notifications.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
          ) : (
            <ul className="space-y-1.5">
              {notifications.map((n: FleetNotification) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => !n.read && markRead(n.id)}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      n.read
                        ? "border-transparent bg-muted/30 text-muted-foreground"
                        : "border-border/60 bg-canvas hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium leading-snug text-foreground">{n.title}</span>
                      {!n.read ? <Badge variant="secondary" className="shrink-0 text-[10px]">New</Badge> : null}
                    </div>
                    {n.body ? (
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{n.body}</p>
                    ) : null}
                    <p className="mt-1.5 text-[10px] tabular-nums text-muted-foreground">
                      {formatNotificationTime(n.createdAt)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function HeaderRefreshButton() {
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);

  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      router.refresh();
      toast.success("Data refreshed");
    } finally {
      window.setTimeout(() => setRefreshing(false), 600);
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className="shrink-0"
      aria-label="Refresh data"
      disabled={refreshing}
      onClick={() => void refresh()}
    >
      <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
    </Button>
  );
}

export function AppHeader() {
  const clock = useLiveClock();
  const [paletteOpen, setPaletteOpen] = React.useState(false);

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 min-w-0 shrink-0 items-center gap-2 overflow-hidden border-b border-border/60 bg-canvas px-2.5 sm:gap-3 sm:px-3 md:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="acrylic group flex h-9 min-w-0 flex-1 max-w-xl items-center gap-2 rounded-xl px-2.5 text-left text-sm text-muted-foreground shadow-soft transition-shadow hover:shadow-float sm:px-3"
            aria-label="Search modules"
          >
            <Search className="size-4 shrink-0 opacity-60" />
            <span className="truncate">Search modules…</span>
            <kbd className="pointer-events-none ml-auto hidden shrink-0 rounded-md border border-border/80 bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
              Ctrl K
            </kbd>
          </button>
        </div>
        <time className="hidden shrink-0 text-xs tabular-nums text-muted-foreground lg:block">{clock}</time>
        <span className="hidden shrink-0 truncate text-xs text-muted-foreground xl:inline">
          {siteConfig.defaultOrg.name}
        </span>
        <HeaderRefreshButton />
        <HeaderNotifications />
        <div className="shrink-0">
          <UserMenu />
        </div>
      </header>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </>
  );
}