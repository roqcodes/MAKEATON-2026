"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ClipboardList, Gauge, Menu, Tractor, Users } from "lucide-react";

import { useStaffSession } from "@/features/session/session-context";
import { canAccessPath } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/overview", label: "Home", icon: Gauge },
  { href: "/bookings", label: "Bookings", icon: CalendarDays },
  { href: "/work-orders", label: "Jobs", icon: ClipboardList },
  { href: "/fleet/machinery", label: "Fleet", icon: Tractor },
  { href: "/customers", label: "Farmers", icon: Users },
  { href: "/finance/invoices", label: "Invoices", icon: ClipboardList },
  { href: "/fleet/maintenance", label: "Maintain", icon: Tractor },
] as const;

type MobileBottomNavProps = {
  onOpenMenu: () => void;
};

export function MobileBottomNav({ onOpenMenu }: MobileBottomNavProps) {
  const pathname = usePathname();
  const session = useStaffSession();
  const visible = tabs
    .filter((tab, index, list) => list.findIndex((item) => item.href === tab.href) === index)
    .filter((tab) => !session || canAccessPath(session.role, tab.href))
    .slice(0, 5);

  return (
    <nav
      className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-30 flex items-stretch justify-around rounded-2xl border border-border/60 bg-canvas/95 px-1 shadow-float backdrop-blur-md sm:inset-x-3 md:hidden"
      aria-label="Mobile navigation"
    >
      {visible.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-2 text-[9.5px] font-medium leading-tight transition-colors sm:text-[10px]",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            <tab.icon className="size-[1.125rem] shrink-0 sm:size-5" strokeWidth={active ? 2.25 : 1.75} />
            <span className="max-w-full truncate">{tab.label}</span>
          </Link>
        );
      })}
      <button
        type="button"
        className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-2 text-[9.5px] font-medium leading-tight text-muted-foreground sm:text-[10px]"
        onClick={onOpenMenu}
      >
        <Menu className="size-[1.125rem] shrink-0 sm:size-5" />
        <span className="max-w-full truncate">Menu</span>
      </button>
    </nav>
  );
}
