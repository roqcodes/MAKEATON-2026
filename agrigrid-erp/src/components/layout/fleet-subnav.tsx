"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useFleet } from "@/features/fleet/fleet-store";
import { computeFleetMetrics } from "@/features/fleet/lib/fleet-metrics";
import { cn } from "@/lib/utils";

type FleetMetrics = ReturnType<typeof computeFleetMetrics>;

type FleetSubnavLink = {
  href: string;
  label: string;
  badge: ((m: FleetMetrics) => number | null) | null;
};

const links: FleetSubnavLink[] = [
  { href: "/fleet", label: "Overview", badge: null },
  { href: "/fleet/machinery", label: "Machinery", badge: (m) => m.machineCount || null },
  { href: "/fleet/tools", label: "Tools", badge: null },
  { href: "/fleet/tool-rentals", label: "Rentals", badge: (m) => m.overdueRentals || null },
  { href: "/fleet/maintenance", label: "Maintenance", badge: (m) => m.maintenanceDue || null },
  { href: "/fleet/breakdowns", label: "Breakdowns", badge: (m) => m.openBreakdowns || null },
  { href: "/fleet/spare-parts", label: "Parts", badge: (m) => m.lowStockParts || null },
];

export function FleetSubnav() {
  const pathname = usePathname();
  const { state } = useFleet();
  const metrics = computeFleetMetrics(state);

  return (
    <nav
      className="shrink-0 border-b border-border/60 bg-canvas/80 px-3 py-2 backdrop-blur-sm sm:px-4 md:px-5"
      aria-label="Fleet sections"
    >
      <div className="flex gap-1 overflow-x-auto overscroll-x-contain pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {links.map((link) => {
          const active =
            link.href === "/fleet"
              ? pathname === "/fleet"
              : pathname === link.href || pathname.startsWith(`${link.href}/`);
          const count = link.badge?.(metrics);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground shadow-soft"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
              aria-current={active ? "page" : undefined}
            >
              {link.label}
              {count != null && count > 0 ? (
                <span
                  className={cn(
                    "min-w-[1.125rem] rounded-md px-1 text-center text-[10px] font-semibold tabular-nums",
                    active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-foreground",
                  )}
                >
                  {count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}