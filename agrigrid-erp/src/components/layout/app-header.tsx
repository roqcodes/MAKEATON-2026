"use client";

import { Bell, Search } from "lucide-react";

import { CommandPalette } from "@/components/layout/command-palette";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { siteConfig } from "@/config/site";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-surface/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      <SidebarTrigger />
      <Separator orientation="vertical" className="mx-1 h-5" />
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <CommandPalette />
        <Button variant="outline" size="sm" className="hidden gap-2 md:flex" disabled>
          <Search data-icon="inline-start" />
          Search
          <kbd className="pointer-events-none hidden rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium sm:inline-block">
            ⌘K
          </kbd>
        </Button>
      </div>
      <div className="flex items-center gap-1">
        <span className="hidden text-xs text-muted-foreground lg:inline">
          {siteConfig.defaultOrg.timezone}
        </span>
        <Button variant="ghost" size="icon" aria-label="Notifications" disabled>
          <Bell />
        </Button>
        <UserMenu />
      </div>
    </header>
  );
}