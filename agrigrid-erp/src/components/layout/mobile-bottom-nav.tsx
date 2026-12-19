"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ClipboardList, Gauge, Menu, Tractor, Users } from "lucide-react";

import { cn } from "@/lib/utils";

const tabs = [
  { href: "/overview", label: "Home", icon: Gauge },
  { href: "/bookings", label: "Bookings", icon: CalendarDays },
  { href: "/work-orders", label: "Jobs", icon: ClipboardList },
  { href: "/fleet/machinery", label: "Fleet", icon: Tractor },
  { href: "/customers", label: "Farmers", icon: Users },
] as const;

type MobileBottomNavProps = {
  onOpenMenu: () => void;
};

export function MobileBottomNav({ onOpenMenu }: MobileBottomNavProps) {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-3 bottom-2 z-30 flex items-stretch justify-around rounded-2xl border border-border/60 bg-canvas pb-[env(safe-area-inset-bottom)] shadow-soft md:hidden"
      aria-label="Mobile navigation"
    >
      {tabs.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            <tab.icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
            <span className="truncate">{tab.label}</span>
          </Link>
        );
      })}
      <button
        type="button"
        className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium text-muted-foreground"
        onClick={onOpenMenu}
      >
        <Menu className="size-5" />
        <span>Menu</span>
      </button>
    </nav>
  );
}