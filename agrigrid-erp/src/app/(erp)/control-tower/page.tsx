"use client";

import * as React from "react";
import { AlertTriangle, Wrench } from "lucide-react";

import { MetricCard } from "@/components/erp/metric-card";
import { PageHeader } from "@/components/erp/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VillageReceivablesTable } from "@/features/analytics/components/analytics-tables";
import { ChartCard } from "@/features/analytics/components/analytics-widgets";
import { useFinance } from "@/features/finance/finance-store";
import { useOrchestration } from "@/features/orchestration/orchestration-store";
import { formatPaise } from "@/lib/domain/finance";
import { getControlTowerMetrics } from "@/lib/services/analytics-service";

export default function ControlTowerPage() {
  const { state: orchestration } = useOrchestration();
  const { state: finance } = useFinance();
  const [season, setSeason] = React.useState("Kharif 2026");

  const metrics = React.useMemo(
    () => getControlTowerMetrics(orchestration, finance, season),
    [orchestration, finance, season],
  );

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Control tower"
        description="Management morning snapshot aggregated read-only from Phases 02–05 transactional stores."
        crumbs={[{ label: "Overview", href: "/overview" }, { label: "Control tower" }]}
        actions={
          <Select value={season} onValueChange={(v) => v && setSeason(v)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Kharif 2026">Kharif 2026</SelectItem>
              <SelectItem value="Rabi 2026">Rabi 2026</SelectItem>
              <SelectItem value="all">All seasons</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <MetricCard
            label="Active bookings"
            value={String(metrics.activeBookings)}
            hint={season === "all" ? "All seasons" : season}
          />
          <MetricCard
            label="Queue depth"
            value={String(metrics.totalQueued)}
            hint="Waiting in FIFO queue"
          />
          <MetricCard
            label="Fleet utilization"
            value={`${metrics.fleetUtilizationPct}%`}
            hint="Allocated / in-service"
          />
          <MetricCard
            label="Receivables"
            value={formatPaise(metrics.totalReceivablesPaise)}
            hint="Outstanding across villages"
          />
          <MetricCard
            label="Open breakdowns"
            value={String(metrics.openBreakdowns)}
            hint="Locked from dispatch"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <ChartCard
            title="Queue depth by service"
            description="Live count from Phase 02 bookings"
            isDemo={false}
          >
            {metrics.queueDepth.length === 0 ? (
              <p className="text-xs text-muted-foreground">No queued bookings for {season}.</p>
            ) : (
              <div className="space-y-2.5">
                {metrics.queueDepth.map((q) => (
                  <div key={q.serviceCode} className="flex items-center justify-between text-sm">
                    <span>{q.serviceName}</span>
                    <Badge variant="outline" className="tabular-nums font-semibold">
                      {q.queuedCount} queued
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </ChartCard>

          <ChartCard
            title="Revenue vs fuel spend"
            description="Issued invoices at 0% GST farm hire"
            isDemo={false}
          >
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Issued revenue</span>
                <span className="tabular-nums font-semibold text-success">
                  {formatPaise(metrics.totalRevenuePaise)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Fuel spend</span>
                <span className="tabular-nums font-semibold text-destructive">
                  {formatPaise(metrics.totalFuelSpendPaise)}
                </span>
              </div>
              <p className="pt-1 text-[11px] text-muted-foreground">
                Note: Revenue recognized at invoice issue date; deferred harvest promises tracked separately in aging.
              </p>
            </div>
          </ChartCard>

          <Card className="border-border/80 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Wrench className="size-4 text-warning-foreground" />
                Maintenance due ({metrics.maintenanceDueMachines.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {metrics.maintenanceDueMachines.length === 0 ? (
                <p className="text-xs text-success">All machines within service interval.</p>
              ) : (
                metrics.maintenanceDueMachines.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-md border border-warning/30 bg-warning/10 px-2.5 py-1.5 text-xs">
                    <span className="flex items-center gap-1.5 font-medium">
                      <AlertTriangle className="size-3.5 text-warning-foreground" />
                      {m.name}
                    </span>
                    <span className="tabular-nums text-muted-foreground">{m.engineHours} hrs</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <section className="space-y-3">
          <h2 className="text-base font-semibold">Top villages by outstanding receivables</h2>
          <VillageReceivablesTable rows={metrics.villageReceivables} />
        </section>
      </div>
    </div>
  );
}
