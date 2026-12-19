"use client";

import dynamic from "next/dynamic";
import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CalendarCheck,
  IndianRupee,
  Layers3,
} from "lucide-react";

import { FilterRail, FilterSection } from "@/components/erp/filter-rail";
import { PageHeader } from "@/components/erp/page-header";
import { ResourceTimeline } from "@/components/erp/resource-timeline";
import { SplitLayout } from "@/components/erp/split-layout";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Workspace, WorkspaceBody } from "@/components/erp/workspace";
import { VillageReceivablesTable } from "@/features/analytics/components/analytics-tables";
import {
  BreakdownAlertList,
  ControlTowerWeeklyCharts,
  QueueDepthWidget,
  SeasonSelect,
  TopVillagesList,
} from "@/features/analytics/components/analytics-widgets";
import { useFinance } from "@/features/finance/finance-store";
import { useOrchestration } from "@/features/orchestration/orchestration-store";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { VILLAGE_COORDINATES } from "@/lib/geo/village-coordinates";
import { formatPaise } from "@/lib/domain/finance";
import { getControlTowerMetrics } from "@/lib/services/analytics-service";
import { cn } from "@/lib/utils";

const MapPanel = dynamic(
  () => import("@/components/erp/map-panel").then((m) => m.MapPanel),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[200px] items-center justify-center bg-muted/30">
        <div className="size-8 animate-pulse rounded-full bg-muted" aria-hidden />
      </div>
    ),
  },
);

export default function ControlTowerPage() {
  const { state: orchestration } = useOrchestration();
  const { state: finance } = useFinance();
  const [season, setSeason] = React.useState("Kharif 2026");
  const [selectedVillage, setSelectedVillage] = React.useState<string | null>(null);
  const [showReceivables, setShowReceivables] = React.useState(false);

  const metrics = React.useMemo(
    () => getControlTowerMetrics(orchestration, finance, season),
    [orchestration, finance, season],
  );

  React.useEffect(() => {
    if (selectedVillage) return;
    const first = metrics.villageReceivables[0]?.villageName;
    if (first) setSelectedVillage(first);
  }, [metrics.villageReceivables, selectedVillage]);

  const maxReceivable = Math.max(
    ...metrics.villageReceivables.map((v) => v.totalOutstandingPaise),
    1,
  );

  const mapMarkers = React.useMemo(
    () =>
      metrics.villageReceivables.map((v) => {
        const coords = VILLAGE_COORDINATES[v.villageName] ?? { lng: 75.85, lat: 22.7 };
        return {
          id: v.villageName,
          lng: coords.lng,
          lat: coords.lat,
          label: v.villageName,
          emphasis: v.totalOutstandingPaise / maxReceivable,
        };
      }),
    [metrics.villageReceivables, maxReceivable],
  );

  const selectedRow = metrics.villageReceivables.find((v) => v.villageName === selectedVillage);

  const leftPane = (
    <FilterRail title="Queues & trends">
      {metrics.openBreakdowns > 0 ? (
        <FilterSection label="Fleet alerts">
          <BreakdownAlertList
            machines={metrics.breakdownMachines}
            count={metrics.openBreakdowns}
          />
        </FilterSection>
      ) : null}
      <FilterSection label="Service queue">
        <QueueDepthWidget rows={metrics.queueDepth} />
      </FilterSection>
      <FilterSection label="Receivables">
        <TopVillagesList
          rows={metrics.villageReceivables}
          onSelectVillage={setSelectedVillage}
        />
        <Button
          type="button"
          variant="link"
          size="sm"
          className="mt-1 h-auto px-0 text-xs"
          onClick={() => setShowReceivables(true)}
        >
          Village ledger
        </Button>
      </FilterSection>
      <FilterSection label="Weekly trends">
        <ControlTowerWeeklyCharts trends={metrics.weeklyTrends} compact />
      </FilterSection>
    </FilterRail>
  );

  const rightPane = (
    <FilterRail
      title="Village detail"
      footer={
        <Button variant="outline" size="sm" className="w-full" nativeButton={false} render={<Link href="/analytics" />}>
          Machine profitability
        </Button>
      }
    >
      {selectedRow ? (
        <div className="space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold tracking-tight">{selectedRow.villageName}</h3>
            <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">
              {formatPaise(selectedRow.totalOutstandingPaise)}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Total outstanding</p>
          </div>
          <dl className="grid grid-cols-2 gap-2 rounded-xl border border-border/60 bg-background p-3 text-sm">
            <DetailStat label="Current" value={formatPaise(selectedRow.currentPaise)} />
            <DetailStat
              label="30d overdue"
              value={formatPaise(selectedRow.overdue30Paise)}
              className="text-warning-foreground"
            />
            <DetailStat
              label="60d+ overdue"
              value={formatPaise(selectedRow.overdue60PlusPaise)}
              className="text-destructive"
            />
            <DetailStat label="Deferred" value={formatPaise(selectedRow.harvestDeferredPaise)} />
          </dl>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Select a village on the map or in the list.</p>
      )}

      <FilterSection label="Maintenance due">
        {metrics.maintenanceDueMachines.length === 0 ? (
          <p className="text-xs text-muted-foreground">No machines due for service.</p>
        ) : (
          <ResourceTimeline
            items={metrics.maintenanceDueMachines.map((m) => ({
              id: m.id,
              title: m.name,
              meta: `${m.engineHours} hrs`,
              tone: "warning" as const,
            }))}
          />
        )}
      </FilterSection>

      <p className="text-[10px] leading-relaxed text-muted-foreground">
        Revenue at invoice issue. Deferred balances use promise date.
      </p>
    </FilterRail>
  );

  return (
    <Workspace>
      <PageHeader
        title="Control tower"
        meta={
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground/80">Season</span>
            <SeasonSelect value={season} onValueChange={setSeason} className="w-[11.5rem]" />
          </div>
        }
      />

      <WorkspaceBody>
        <div className="shrink-0 border-b border-border/60 bg-background px-3 py-2.5 sm:px-4 md:px-6 md:py-3">
          <StatStrip scroll className="w-full">
            <Stat compact icon={CalendarCheck} label="Active bookings" value={String(metrics.activeBookings)} />
            <Stat compact icon={Layers3} tone="info" label="Queued" value={String(metrics.totalQueued)} />
            <Stat compact icon={Activity} tone="success" label="Utilization" value={`${metrics.fleetUtilizationPct}%`} />
            <Stat compact icon={IndianRupee} tone="warning" label="Overdue" value={formatPaise(metrics.overdueReceivablesPaise)} />
            <Stat
              compact
              icon={AlertTriangle}
              tone="danger"
              label="Breakdowns"
              value={String(metrics.openBreakdowns)}
              className={cn(metrics.openBreakdowns > 0 && "ring-1 ring-destructive/30")}
            />
          </StatStrip>
        </div>

        <SplitLayout
          className="min-h-0 flex-1"
          leftLabel="Queues"
          rightLabel="Detail"
          left={leftPane}
          right={rightPane}
          center={
            <div className="flex h-full min-h-0 flex-1 flex-col bg-background p-3 md:p-4">
              <div className="relative min-h-[220px] flex-1 overflow-hidden rounded-xl border border-border/60 bg-canvas shadow-soft">
                <MapPanel
                  markers={mapMarkers}
                  selectedId={selectedVillage}
                  onMarkerSelect={setSelectedVillage}
                  className="absolute inset-0 size-full"
                />
              </div>
            </div>
          }
        />
      </WorkspaceBody>

      <Dialog open={showReceivables} onOpenChange={setShowReceivables}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-hidden p-0 sm:max-w-4xl">
          <DialogHeader className="border-b border-border/60 px-4 py-3 sm:px-6 sm:py-4">
            <DialogTitle className="font-display">Village receivables</DialogTitle>
          </DialogHeader>
          <div className="max-h-[calc(100dvh-8rem)] overflow-auto p-3 sm:p-4 md:p-6">
            <VillageReceivablesTable rows={metrics.villageReceivables} />
          </div>
        </DialogContent>
      </Dialog>
    </Workspace>
  );
}

function DetailStat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className={cn("tabular-nums font-medium", className)}>{value}</dd>
    </div>
  );
}