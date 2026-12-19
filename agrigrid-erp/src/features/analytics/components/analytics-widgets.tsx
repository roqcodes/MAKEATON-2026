"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { SearchSelect } from "@/components/erp/search-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPaise } from "@/lib/domain/finance";
import type { Machine } from "@/lib/domain/fleet";
import { isDemoMode } from "@/lib/data/runtime";
import type {
  QueueDepthRow,
  VillageReceivableRow,
  WeeklyTrendPoint,
} from "@/lib/services/analytics-service";
import { cn } from "@/lib/utils";

export function ChartCard({
  title,
  description,
  isDemo,
  children,
}: {
  title: string;
  description?: string;
  isDemo?: boolean;
  children: React.ReactNode;
}) {
  const demo = isDemo ?? isDemoMode();
  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          {description ? <CardDescription className="text-xs">{description}</CardDescription> : null}
        </div>
        {demo ? (
          <Badge variant="outline" className="text-[10px] text-muted-foreground">
            Sample data
          </Badge>
        ) : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

const DEFAULT_SEASON_OPTIONS = [
  { value: "Kharif 2026", label: "Kharif 2026" },
  { value: "Rabi 2026", label: "Rabi 2026" },
  { value: "all", label: "All seasons" },
];

export function SeasonSelect({
  value,
  onValueChange,
  className,
  options = DEFAULT_SEASON_OPTIONS,
}: {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  options?: { value: string; label: string }[];
}) {
  return (
    <SearchSelect
      value={value}
      onValueChange={onValueChange}
      options={options}
      className={cn("w-[148px]", className)}
      aria-label="Season"
    />
  );
}

export function QueueDepthWidget({ rows }: { rows: QueueDepthRow[] }) {
  const max = Math.max(...rows.map((q) => q.queuedCount), 1);
  if (rows.length === 0) {
    return <p className="text-xs text-muted-foreground">No queued jobs.</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((q) => (
        <li key={q.serviceCode}>
          <div className="mb-1 flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0 truncate font-medium">{q.serviceName}</span>
            <span className="tabular-nums text-xs text-muted-foreground">{q.queuedCount}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${(q.queuedCount / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TopVillagesList({
  rows,
  limit = 5,
  onSelectVillage,
}: {
  rows: VillageReceivableRow[];
  limit?: number;
  onSelectVillage?: (villageName: string) => void;
}) {
  const top = rows.slice(0, limit);
  if (top.length === 0) {
    return <p className="text-xs text-muted-foreground">No outstanding receivables.</p>;
  }
  return (
    <ul className="space-y-2">
      {top.map((r) => (
        <li key={r.villageName}>
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 rounded-lg px-1 py-0.5 text-left text-sm transition-colors hover:bg-muted/40"
            onClick={() => onSelectVillage?.(r.villageName)}
          >
            <span className="min-w-0 truncate font-medium">{r.villageName}</span>
            <span className="shrink-0 tabular-nums text-xs font-semibold">
              {formatPaise(r.totalOutstandingPaise)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function BreakdownAlertList({
  machines,
  count,
}: {
  machines: Machine[];
  count: number;
}) {
  if (count === 0) return null;
  return (
    <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
        <AlertTriangle className="size-4 shrink-0" aria-hidden />
        {count} open breakdown{count === 1 ? "" : "s"}
      </div>
      <ul className="mt-2 space-y-1.5">
        {machines.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="font-medium">{m.name}</span>
            <Button
              variant="link"
              size="sm"
              className="h-auto p-0 text-xs"
              nativeButton={false}
              render={<Link href="/fleet/breakdowns" />}
            >
              View asset
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function WeeklyLineChart({
  data,
  dataKey,
  stroke,
  valueFormatter,
  compact = false,
}: {
  data: WeeklyTrendPoint[];
  dataKey: "bookings" | "revenuePaise" | "fuelSpendPaise";
  stroke: string;
  valueFormatter: (n: number) => string;
  compact?: boolean;
}) {
  const chartData = data.map((d) => ({
    label: d.label,
    value: dataKey === "bookings" ? d.bookings : d[dataKey] / 100,
  }));

  const heightClass = compact ? "h-[72px]" : "h-[140px]";

  return (
    <div className={cn("w-full min-w-0", heightClass)}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart
          data={chartData}
          margin={{ top: 2, right: 2, left: compact ? -24 : -16, bottom: 0 }}
        >
          {!compact ? (
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" vertical={false} />
          ) : null}
          <XAxis dataKey="label" hide={compact} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
          <YAxis hide={compact} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={40} />
          <Tooltip
            formatter={(value) => [valueFormatter(Number(value ?? 0)), ""]}
            labelFormatter={(l) => `Week of ${l}`}
            contentStyle={{ fontSize: 12, borderRadius: 12 }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={stroke}
            strokeWidth={compact ? 1.5 : 2}
            dot={compact ? false : { r: 2, fill: stroke }}
            activeDot={compact ? { r: 3 } : { r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const WEEKLY_CHART_SPECS = [
  {
    title: "Bookings",
    dataKey: "bookings" as const,
    stroke: "var(--chart-1)",
    format: (v: number) => String(Math.round(v)),
  },
  {
    title: "Revenue",
    dataKey: "revenuePaise" as const,
    stroke: "var(--chart-2)",
    format: (v: number) => formatPaise(Math.round(v * 100)),
  },
  {
    title: "Fuel",
    dataKey: "fuelSpendPaise" as const,
    stroke: "var(--chart-4)",
    format: (v: number) => formatPaise(Math.round(v * 100)),
  },
];

export function ControlTowerWeeklyCharts({
  trends,
  compact = false,
}: {
  trends: WeeklyTrendPoint[];
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="space-y-2">
        {WEEKLY_CHART_SPECS.map((spec) => (
          <div
            key={spec.dataKey}
            className="rounded-xl border border-border/60 bg-background px-3 py-2"
          >
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {spec.title} / week
            </p>
            <WeeklyLineChart
              compact
              data={trends}
              dataKey={spec.dataKey}
              stroke={spec.stroke}
              valueFormatter={spec.format}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {WEEKLY_CHART_SPECS.map((spec) => (
        <ChartCard key={spec.dataKey} title={`${spec.title} / week`}>
          <WeeklyLineChart
            data={trends}
            dataKey={spec.dataKey}
            stroke={spec.stroke}
            valueFormatter={spec.format}
          />
        </ChartCard>
      ))}
    </div>
  );
}