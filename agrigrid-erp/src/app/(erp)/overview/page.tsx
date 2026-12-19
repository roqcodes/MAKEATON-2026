"use client";

import { motion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { MetricCard } from "@/components/erp/metric-card";
import { PageHeader } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  operationalAlerts,
  overviewMetrics,
  receivablesByVillage,
  scheduleQueue,
  utilizationByMachine,
} from "@/lib/dev/overview-data";
export default function OverviewPage() {
  return (
    <>
      <PageHeader
        title="Operations overview"
        description="Live pulse for Dharti Agri Rentals — bookings, fleet utilization, receivables, and field alerts. Data shown is development seed until Supabase is connected."
        crumbs={[{ label: "Overview", href: "/overview" }, { label: "Operations" }]}
      />
      <motion.div
        className="flex flex-col gap-6 p-4 md:p-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          <MetricCard label="Open enquiries" value={String(overviewMetrics.openEnquiries)} hint="Includes 2 missed calls" />
          <MetricCard label="Active bookings" value={String(overviewMetrics.activeBookings)} trend={{ label: "+4 vs yesterday", positive: true }} />
          <MetricCard label="Fleet utilization" value={overviewMetrics.machinesUtilized} hint="Weighted by engine hours" />
          <MetricCard label="Operators on duty" value={`${overviewMetrics.operatorsOnDuty}/10`} />
          <MetricCard label="Village receivables" value={overviewMetrics.villageReceivables} hint="Post-harvest deferred" />
          <MetricCard label="Overdue tool rentals" value={String(overviewMetrics.toolRentalsOverdue)} trend={{ label: "Action required", positive: false }} />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Receivables by village</CardTitle>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={receivablesByVillage} margin={{ left: 8, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                  <XAxis dataKey="village" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(v) => `₹${v / 1000}k`} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value) => [
                      `₹${Number(value ?? 0).toLocaleString("en-IN")}`,
                      "Outstanding",
                    ]}
                  />
                  <Bar dataKey="amount" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Operational alerts</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {operationalAlerts.map((alert) => (
                <Alert
                  key={alert.title}
                  variant={alert.severity === "danger" ? "destructive" : "default"}
                  className={alert.severity === "warning" ? "border-warning/40 bg-warning/5" : undefined}
                >
                  <AlertTitle className="text-sm">{alert.title}</AlertTitle>
                  <AlertDescription className="text-xs">{alert.detail}</AlertDescription>
                </Alert>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Fair queue snapshot</CardTitle>
            </CardHeader>
            <CardContent>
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
                        <div className="flex flex-col">
                          <span className="text-sm">{row.farmer}</span>
                          <span className="text-xs text-muted-foreground">{row.village}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{row.service}</TableCell>
                      <TableCell className="tabular-nums text-right text-sm">{row.acres} ac</TableCell>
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Machine utilization (season)</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-3">
                {utilizationByMachine.map((m) => (
                  <li key={m.name} className="flex flex-col gap-1">
                    <div className="flex justify-between text-sm">
                      <span>{m.name}</span>
                      <span className="tabular-nums text-muted-foreground">{m.utilization}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <motion.div
                        className="h-full rounded-full bg-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${m.utilization}%` }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                Queue positions and statuses map to booking workflow in Phase 02. GST on farm hire remains
                zero-rated per scenario.
              </p>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </>
  );
}