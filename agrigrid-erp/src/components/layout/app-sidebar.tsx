"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Tractor } from "lucide-react";

import { erpNavigation, type NavGroup, type NavItem } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { useStaffSession } from "@/features/session/session-context";
import { homeForRole, navigationForRole } from "@/lib/auth/rbac";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const EXPANDED_KEY = "agrigrid-sidebar-expanded";
const OPEN_GROUPS_KEY = "agrigrid-nav-open-groups";

function groupIsActive(group: NavGroup, pathname: string) {
  return group.items.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
}

function loadOpenGroups(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(OPEN_GROUPS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
}

function NavSubLink({ item, pathname, nested }: { item: NavItem; pathname: string; nested?: boolean }) {
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

  if (item.disabled) {
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-muted-foreground opacity-60",
          nested && "pl-7",
        )}
      >
        <item.icon className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{item.title}</span>
        {item.badge === "planned" ? (
          <Badge variant="outline" className="text-[10px]">
            Soon
          </Badge>
        ) : null}
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors",
        nested ? "pl-7" : "pl-2",
        active
          ? "bg-accent font-medium text-accent-foreground"
          : "text-foreground/90 hover:bg-muted",
      )}
      aria-current={active ? "page" : undefined}
    >
      <item.icon className="size-4 shrink-0 opacity-80" />
      <span className="min-w-0 flex-1 truncate">{item.title}</span>
      {item.badge === "planned" ? (
        <Badge variant="outline" className="text-[10px]">
          Soon
        </Badge>
      ) : null}
    </Link>
  );
}

function CollapsedGroupFlyout({
  group,
  pathname,
  open,
  onOpenChange,
}: {
  group: NavGroup;
  pathname: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const active = groupIsActive(group, pathname);

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className={cn(
              "flex size-9 items-center justify-center rounded-xl transition-colors",
              active
                ? "bg-accent text-accent-foreground shadow-soft"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            aria-label={group.label}
          >
            <group.icon className="size-[18px]" strokeWidth={active ? 2.25 : 1.75} />
          </button>
        }
      />
      <PopoverContent side="right" align="start" className="w-60 p-1.5" sideOffset={8}>
        <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {group.label}
        </p>
        <div className="flex flex-col gap-0.5">
          {group.items.map((item) => (
            <div key={item.href} onClick={() => onOpenChange(false)}>
              <NavSubLink item={item} pathname={pathname} />
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ExpandedNavGroup({
  group,
  pathname,
  open,
  onOpenChange,
}: {
  group: NavGroup;
  pathname: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const active = groupIsActive(group, pathname);

  return (
    <Collapsible open={open} onOpenChange={onOpenChange} className="group/nav">
      <CollapsibleTrigger
        className={cn(
          "flex h-9 w-full items-center gap-1.5 rounded-xl px-2 text-left text-sm transition-colors",
          active ? "text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        <group.icon className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate font-medium">{group.label}</span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 opacity-60 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden">
        <div className="flex flex-col gap-0.5 py-1">
          {group.items.map((item) => (
            <NavSubLink key={item.href} item={item} pathname={pathname} nested />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const [expanded, setExpanded] = React.useState(false);
  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>({});
  const [flyoutGroup, setFlyoutGroup] = React.useState<string | null>(null);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    try {
      setExpanded(localStorage.getItem(EXPANDED_KEY) === "true");
      setOpenGroups(loadOpenGroups());
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    erpNavigation.forEach((group) => {
      if (groupIsActive(group, pathname)) {
        setOpenGroups((prev) => {
          const next = { ...prev, [group.label]: true };
          try {
            localStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify(next));
          } catch {
            /* ignore */
          }
          return next;
        });
      }
    });
  }, [pathname]);

  const toggleExpanded = React.useCallback(() => {
    setExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(EXPANDED_KEY, String(next));
      } catch {
        /* ignore */
      }
      if (!next) setFlyoutGroup(null);
      return next;
    });
  }, []);

  const setGroupOpen = React.useCallback((label: string, open: boolean) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [label]: open };
      try {
        localStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const widthClass = expanded
    ? "w-[var(--sidebar-width-expanded)]"
    : "w-[var(--sidebar-width-collapsed)]";
  const session = useStaffSession();
  const groups = session ? navigationForRole(session.role) : erpNavigation;
  const homeHref = session ? homeForRole(session.role) : "/overview";

  return (
    <TooltipProvider delay={expanded ? 99_999 : 120}>
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-border/60 bg-canvas py-3 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:flex md:h-svh",
          widthClass,
          expanded ? "px-1.5" : "items-center px-1",
        )}
        aria-label="Application sidebar"
      >
        {expanded ? (
          <Link
            href={homeHref}
            className="mb-2 flex items-center gap-2 rounded-xl px-1.5 py-1.5 transition-colors hover:bg-muted"
          >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-float">
              <Tractor className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold tracking-tight">{siteConfig.name}</p>
              <p className="truncate text-xs text-muted-foreground">{siteConfig.defaultOrg.name}</p>
            </div>
          </Link>
        ) : (
          <Tooltip>
            <TooltipTrigger
              render={
                <Link
                  href={homeHref}
                  className="mb-2 flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-float"
                >
                  <Tractor className="size-5" />
                </Link>
              }
            />
            <TooltipContent side="right">{siteConfig.name}</TooltipContent>
          </Tooltip>
        )}

        <nav
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-y-contain",
            !expanded && "items-center",
          )}
        >
          {groups.map((group) =>
            expanded ? (
              <ExpandedNavGroup
                key={group.label}
                group={group}
                pathname={pathname}
                open={openGroups[group.label] ?? false}
                onOpenChange={(open) => setGroupOpen(group.label, open)}
              />
            ) : (
              <CollapsedGroupFlyout
                key={group.label}
                group={group}
                pathname={pathname}
                open={flyoutGroup === group.label}
                onOpenChange={(open) => setFlyoutGroup(open ? group.label : null)}
              />
            ),
          )}
        </nav>

        <Button
          type="button"
          variant="ghost"
          className={cn(
            "mt-2 shrink-0 rounded-xl text-muted-foreground",
            expanded ? "h-8 w-full justify-start gap-1.5 px-2" : "size-9",
          )}
          aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
          onClick={toggleExpanded}
        >
          {expanded ? (
            <>
              <ChevronLeft className="size-4" />
              <span className="text-sm">Collapse</span>
            </>
          ) : (
            <ChevronRight className="size-4" />
          )}
        </Button>

        {!hydrated ? <span className="sr-only">Loading sidebar</span> : null}
      </aside>
    </TooltipProvider>
  );
}