"use client";

import * as React from "react";
import { Bell, Search } from "lucide-react";

import { CommandPalette } from "@/components/layout/command-palette";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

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

export function AppHeader() {
  const clock = useLiveClock();
  const [paletteOpen, setPaletteOpen] = React.useState(false);

  return (
  <>
    <header className="sticky top-0 z-20 flex h-14 min-w-0 shrink-0 items-center gap-3 overflow-hidden border-b border-border/60 bg-canvas px-3 md:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-2 md:gap-3">
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="acrylic group flex h-9 min-w-0 flex-1 max-w-xl items-center gap-2 rounded-xl px-3 text-left text-sm text-muted-foreground shadow-soft transition-shadow hover:shadow-float"
          aria-label="Search modules"
        >
          <Search className="size-4 shrink-0 opacity-60" />
          <span className="truncate">Search modules…</span>
          <kbd className="pointer-events-none ml-auto hidden rounded-md border border-border/80 bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
            Ctrl K
          </kbd>
        </button>
      </div>
      <time className="hidden text-xs tabular-nums text-muted-foreground lg:block">{clock}</time>
      <span className="hidden text-xs text-muted-foreground xl:inline">
        {siteConfig.defaultOrg.name}
      </span>
      <Button variant="ghost" size="icon-sm" aria-label="Notifications" disabled>
        <Bell className="size-4" />
      </Button>
      <UserMenu />
    </header>
    <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
  </>
  );
}