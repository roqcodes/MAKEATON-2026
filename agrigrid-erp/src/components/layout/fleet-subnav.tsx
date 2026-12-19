"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const links = [
  { href: "/fleet/machinery", label: "Machinery" },
  { href: "/fleet/tools", label: "Tools" },
  { href: "/fleet/tool-rentals", label: "Rentals" },
  { href: "/fleet/maintenance", label: "Maintenance" },
  { href: "/fleet/breakdowns", label: "Breakdowns" },
  { href: "/fleet/spare-parts", label: "Parts" },
] as const;

export function FleetSubnav() {
  const pathname = usePathname();

  return (
    <nav
      className="acrylic-inset flex gap-1 overflow-x-auto border-b border-primary/10 px-4 py-2 md:px-6"
      aria-label="Fleet sections"
    >
      {links.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
              active
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}