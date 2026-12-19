"use client";

import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Factory,
  Hammer,
  Package,
  Tractor,
  TriangleAlert,
  Wrench,
} from "lucide-react";

import { Stat, StatStrip } from "@/components/erp/stat";
import { Button } from "@/components/ui/button";
import { FleetPageShell } from "@/features/fleet/components/fleet-page-shell";
import { FleetPanel } from "@/features/fleet/components/fleet-panel";
import { useFleet } from "@/features/fleet/fleet-store";
import {
  computeFleetMetrics,
  formatHeldDeposits,
} from "@/features/fleet/lib/fleet-metrics";
import { calculateMaintenanceDue } from "@/lib/domain/fleet";
import { cn } from "@/lib/utils";

const shortcuts = [
  { href: "/fleet/machinery", label: "Machinery", icon: Tractor, desc: "Tractors, combines, implements" },
  { href: "/fleet/tools", label: "Small tools", icon: Hammer, desc: "SKU inventory and rates" },
  { href: "/fleet/tool-rentals", label: "Rentals", icon: Package, desc: "Checkouts and deposits" },
  { href: "/fleet/maintenance", label: "Maintenance", icon: Wrench, desc: "Service schedules" },
  { href: "/fleet/breakdowns", label: "Breakdowns", icon: Factory, desc: "Incidents and clears" },
  { href: "/fleet/spare-parts", label: "Spare parts", icon: Boxes, desc: "Stock and movements" },
] as const;

export default function FleetOverviewPage() {
  const { state } = useFleet();
  const metrics = computeFleetMetrics(state);

  const attention: { id: string; title: string; detail: string; href: string; tone: string }[] = [];

  for (const s of state.maintenanceSchedules) {
    if (!s.isActive) continue;
    const m = state.machines.find((x) => x.id === s.machineId);
    if (!m) continue;
    const due = calculateMaintenanceDue(
      m.engineHours,
      s.lastServiceEngineHours,
      s.intervalEngineHours,
    );
    if (!due.isDue && !due.isDueSoon) continue;
    attention.push({
      id: `maint-${s.id}`,
      title: m.name,
      detail: due.isDue
        ? `${s.taskName} · ${due.overdueBy}h overdue`
        : `${s.taskName} · nearly due (${due.hoursRemaining}h remaining)`,
      href: "/fleet/maintenance",
      tone: due.isDue
        ? "border-destructive/30 bg-destructive/5"
        : "border-warning/40 bg-warning/10",
    });
  }

  for (const b of state.breakdowns.filter((x) => x.status !== "resolved").slice(0, 4)) {
    const m = state.machines.find((x) => x.id === b.machineId);
    attention.push({
      id: b.id,
      title: m?.name ?? b.incidentNo,
      detail: b.description.slice(0, 72),
      href: "/fleet/breakdowns",
      tone: "border-destructive/30 bg-destructive/5",
    });
  }

  for (const r of state.toolRentals.filter((x) => x.status === "overdue").slice(0, 3)) {
    const tool = state.tools.find((t) => t.id === r.toolId);
    attention.push({
      id: r.id,
      title: tool?.name ?? r.rentalNo,
      detail: `Rental ${r.rentalNo} overdue`,
      href: "/fleet/tool-rentals",
      tone: "border-destructive/30 bg-destructive/5",
    });
  }

  return (
    <FleetPageShell title="Fleet">
      <StatStrip>
        <Stat
          compact
          icon={Tractor}
          label="Machines available"
          value={`${metrics.machinesAvailable}/${metrics.machineCount}`}
          tone={metrics.machinesDown > 0 ? "warning" : "success"}
        />
        <Stat
          compact
          icon={Wrench}
          label="Service due"
          value={String(metrics.maintenanceDue)}
          tone={metrics.maintenanceDue > 0 ? "danger" : "default"}
        />
        <Stat
          compact
          icon={TriangleAlert}
          label="Open breakdowns"
          value={String(metrics.openBreakdowns)}
          tone={metrics.openBreakdowns > 0 ? "danger" : "success"}
        />
        <Stat
          compact
          icon={Package}
          label="Tool rentals active"
          value={String(metrics.activeRentals)}
          tone={metrics.overdueRentals > 0 ? "warning" : "default"}
        />
      </StatStrip>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <FleetPanel title="Needs attention">
          {attention.length === 0 ? (
            <p className="text-sm text-muted-foreground">No overdue services, breakdowns, or rentals.</p>
          ) : (
            <ul className="space-y-2">
              {attention.slice(0, 8).map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-start justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors hover:bg-muted/40",
                      item.tone,
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.detail}</p>
                    </div>
                    <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </FleetPanel>

        <FleetPanel title="Quick open">
          <div className="grid gap-2 sm:grid-cols-2">
            {shortcuts.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.href}
                  variant="outline"
                  nativeButton={false}
                  render={<Link href={item.href} />}
                  className="h-auto flex-col items-start gap-1 rounded-xl px-3 py-3 text-left"
                >
                  <span className="flex w-full items-center gap-2 font-medium">
                    <Icon className="size-4 text-primary" />
                    {item.label}
                  </span>
                  <span className="w-full text-xs font-normal text-muted-foreground">{item.desc}</span>
                </Button>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-border/60 bg-background/80 p-3 text-xs">
            <div>
              <p className="text-muted-foreground">Tools on yard</p>
              <p className="mt-0.5 tabular-nums font-semibold">{metrics.toolUnitsAvailable} units</p>
            </div>
            <div>
              <p className="text-muted-foreground">Deposits held</p>
              <p className="mt-0.5 tabular-nums font-semibold">
                {formatHeldDeposits(metrics.depositsHeldInr)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Low-stock parts</p>
              <p className="mt-0.5 tabular-nums font-semibold">{metrics.lowStockParts}</p>
            </div>
            <div>
              <p className="text-muted-foreground">In field / allocated</p>
              <p className="mt-0.5 tabular-nums font-semibold">{metrics.machinesInService}</p>
            </div>
          </div>
        </FleetPanel>
      </div>
    </FleetPageShell>
  );
}