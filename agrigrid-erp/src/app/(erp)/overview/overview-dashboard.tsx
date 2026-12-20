"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  CalendarDays,
  CloudRain,
  Hammer,
  IndianRupee,
  TriangleAlert,
  Tractor,
  Users,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ErpTable } from "@/components/erp/erp-table";
import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { StatusBadge } from "@/components/erp/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { siteConfig } from "@/config/site";
import { useStaffSession } from "@/features/session/session-context";
import type { OverviewDashboard } from "@/lib/services/overview";
import { cn } from "@/lib/utils";
import {
  AccountsDashboard,
  MechanicDashboard,
} from "./role-dashboards";

const ALERT_ICON = {
  warning: Wrench,
  danger: TriangleAlert,
  info: CloudRain,
} as const;

const BAR_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
];

function OverviewPanel({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft md:p-5",
        className,
      )}
    >
      <div className="mb-4 flex min-w-0 flex-wrap items-center justify-between gap-2 sm:gap-3">
        <h2 className="min-w-0 font-display text-[15px] font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function OverviewDashboardView({
  orgName,
  data,
}: {
  orgName: string;
  data: OverviewDashboard;
}) {
  const session = useStaffSession();
  const role = session?.role;

  const now = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: siteConfig.defaultOrg.timezone,
  }).format(new Date());

  if (role === "mechanic") {
    return <MechanicDashboard orgName={orgName} dateLabel={now} />;
  }
  if (role === "accounts") {
    return <AccountsDashboard orgName={orgName} dateLabel={now} />;
  }

  const { metrics, receivablesByVillage, scheduleQueue, utilizationByMachine, operationalAlerts } =
    data;

  const operatorLabel =
    metrics.operatorsCapacity > 0
      ? `${metrics.operatorsOnDuty}/${metrics.operatorsCapacity}`
      : String(metrics.operatorsOnDuty);

  return (
    <>
      <PageHeader
        title="Operations overview"
        meta={
          <p className="text-xs text-muted-foreground tabular-nums">
            {orgName} · {now}
          </p>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" nativeButton={false} render={<Link href="/bookings" />}>
              Bookings
              <CalendarDays className="size-4" />
            </Button>
            <Button variant="harvest" nativeButton={false} render={<Link href="/analytics" />}>
              Performance
              <BarChart3 className="size-4" />
            </Button>
          </div>
        }
      />

      <motion.div
        className="erp-page-body"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        <StatStrip scroll className="w-full">
          <Stat
            compact
            icon={CalendarCheck}
            label="Active bookings"
            value={String(metrics.activeBookings)}
            className="min-w-[148px]"
          />
          <Stat
            compact
            icon={Tractor}
            tone="success"
            label="Fleet use"
            value={metrics.machinesUtilized}
            className="min-w-[148px]"
          />
          <Stat
            compact
            icon={Users}
            label="Operators"
            value={operatorLabel}
            className="min-w-[148px]"
          />
          <Stat
            compact
            icon={IndianRupee}
            tone="warning"
            label="Receivables"
            value={metrics.villageReceivables}
            className="min-w-[148px]"
          />
          <Stat
            compact
            icon={Hammer}
            tone="danger"
            label="Tool rentals late"
            value={String(metrics.toolRentalsOverdue)}
            className={cn(
              "min-w-[148px]",
              metrics.toolRentalsOverdue > 0 && "ring-1 ring-destructive/25",
            )}
          />
        </StatStrip>

        <div className="grid gap-4 lg:grid-cols-5">
          <OverviewPanel
            title="Receivables by village"
            className="lg:col-span-3"
            action={
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                nativeButton={false}
                render={<Link href="/finance/payments" />}
              >
                Ledger
                <ArrowRight className="size-3.5" />
              </Button>
            }
          >
            {receivablesByVillage.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No outstanding invoices by village yet.
              </p>
            ) : (
              <div className="h-[260px] min-h-[260px] w-full min-w-0">
                <ResponsiveContainer width="100%" height={260} minWidth={0}>
                  <BarChart
                    data={receivablesByVillage}
                    margin={{ top: 4, right: 4, left: -8, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="4 6" vertical={false} className="stroke-border/50" />
                    <XAxis
                      dataKey="village"
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => `₹${v / 1000}k`}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                      width={44}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--muted)", opacity: 0.35 }}
                      formatter={(value) => [
                        `₹${Number(value ?? 0).toLocaleString("en-IN")}`,
                        "Outstanding",
                      ]}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid var(--border)",
                        background: "var(--popover)",
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={48}>
                      {receivablesByVillage.map((_, i) => (
                        <Cell
                          key={receivablesByVillage[i]!.village}
                          fill={BAR_COLORS[i % BAR_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </OverviewPanel>

          <OverviewPanel title="Alerts" className="lg:col-span-2">
            {operationalAlerts.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No active alerts.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {operationalAlerts.map((alert) => {
                  const Icon = ALERT_ICON[alert.severity];
                  return (
                    <li
                      key={`${alert.title}-${alert.detail}`}
                      className={cn(
                        "flex gap-3 rounded-xl px-3 py-2.5",
                        alert.severity === "danger" && "bg-destructive/5",
                        alert.severity === "warning" && "bg-warning/10",
                        alert.severity === "info" && "bg-muted/60",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                          alert.severity === "danger" && "bg-destructive/15 text-destructive",
                          alert.severity === "warning" && "bg-warning/20 text-warning-foreground",
                          alert.severity === "info" && "bg-primary/10 text-primary",
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-snug">{alert.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {alert.detail}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </OverviewPanel>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <OverviewPanel
            title="Queue"
            action={
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                nativeButton={false}
                render={<Link href="/schedule" />}
              >
                Schedule
                <ArrowRight className="size-3.5" />
              </Button>
            }
          >
            {scheduleQueue.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No bookings in the scheduling queue.
              </p>
            ) : (
              <ErpTable flush className="shadow-none ring-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Booking</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Service</TableHead>
                      <TableHead className="text-right">Area</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {scheduleQueue.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-mono text-xs">{row.id}</TableCell>
                        <TableCell>
                          <span className="block text-sm font-medium">{row.farmer}</span>
                          <span className="text-xs text-muted-foreground">{row.village}</span>
                        </TableCell>
                        <TableCell className="text-sm">{row.service}</TableCell>
                        <TableCell className="tabular-nums text-right text-sm">
                          {row.acres > 0 ? `${row.acres} ac` : "—"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            status={
                              row.status === "in_progress"
                                ? "in_progress"
                                : row.status === "scheduled"
                                  ? "scheduled"
                                  : "pending"
                            }
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ErpTable>
            )}
          </OverviewPanel>

          <OverviewPanel title="Machine utilization">
            {utilizationByMachine.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Add fleet assets to see utilization.
              </p>
            ) : (
              <ul className="space-y-4">
                {utilizationByMachine.map((m, i) => (
                  <li key={m.name}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium">{m.name}</span>
                      <span className="tabular-nums text-sm font-semibold text-primary">
                        {m.utilization}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className="h-full rounded-full bg-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${m.utilization}%` }}
                        transition={{ duration: 0.45, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </OverviewPanel>
        </div>
      </motion.div>
    </>
  );
}