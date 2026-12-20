"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { erpNavigation, type NavItem } from "@/config/navigation";
import { useStaffSession } from "@/features/session/session-context";
import { navigationForRole } from "@/lib/auth/rbac";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

function NavRow({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

  if (item.disabled) {
    return (
      <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground opacity-60">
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
        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
        active ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted",
      )}
    >
      <item.icon className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{item.title}</span>
    </Link>
  );
}

type NavMenuSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function NavMenuSheet({ open, onOpenChange }: NavMenuSheetProps) {
  const session = useStaffSession();
  const groups = session ? navigationForRole(session.role) : erpNavigation;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[min(88vw,320px)] gap-0 p-0">
        <SheetHeader className="shrink-0 border-b border-border/60 px-4 py-4 pr-12 text-left">
          <SheetTitle className="font-display text-lg tracking-tight">Modules</SheetTitle>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-2 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {groups.map((group) => (
            <div key={group.label} className="mb-4">
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <div key={item.href} onClick={() => onOpenChange(false)}>
                    <NavRow item={item} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}