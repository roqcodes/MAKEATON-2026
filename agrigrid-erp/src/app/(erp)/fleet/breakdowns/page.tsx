"use client";

import * as React from "react";
import { Bell, CheckCircle2, Siren } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BreakdownForm } from "@/features/fleet/components/breakdown-form";
import { FleetStatusCard } from "@/features/fleet/components/fleet-status-card";
import { useFleet } from "@/features/fleet/fleet-store";
import type { BreakdownSeverity } from "@/lib/domain/status";

const severityStyles: Record<BreakdownSeverity, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-warning/15 text-warning-foreground border-warning/30",
  high: "bg-destructive/10 text-destructive border-destructive/30",
  critical: "bg-destructive text-white border-destructive",
};

export default function BreakdownsPage() {
  const { state, reportBreakdown, resolveBreakdown, markNotificationRead } = useFleet();
  const [formOpen, setFormOpen] = React.useState(false);

  const openIncidents = state.breakdowns.filter((b) => b.status !== "resolved");
  const mechanicAlerts = state.notifications.filter((n) => n.targetRole === "mechanic");
  const unreadAlerts = mechanicAlerts.filter((n) => !n.read).length;

  const getMachineName = (id: string) => state.machines.find((m) => m.id === id)?.name ?? id;

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Breakdowns"
        description="Log field breakdown incidents, lock affected machines as DOWN until cleared, and notify the mechanic role immediately."
        crumbs={[
          { label: "Operations", href: "/overview" },
          { label: "Fleet & assets" },
          { label: "Breakdowns" },
        ]}
        actions={
          <Button variant="destructive" onClick={() => setFormOpen(true)}>
            <Siren className="mr-1.5 size-4" />
            Report breakdown
          </Button>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <FleetStatusCard
            label="Open incidents"
            count={openIncidents.length}
            subtitle="Machine unavailable for dispatch"
            tone={openIncidents.length > 0 ? "danger" : "success"}
          />
          <FleetStatusCard
            label="Unread mechanic alerts"
            count={unreadAlerts}
            subtitle="In-app notifications queue"
            tone={unreadAlerts > 0 ? "warning" : "default"}
          />
          <FleetStatusCard
            label="Resolved incidents"
            count={state.breakdowns.length - openIncidents.length}
            subtitle="Cleared back to fleet"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="overflow-x-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Incident</TableHead>
                    <TableHead>Machine</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.breakdowns.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-mono text-xs font-medium">
                        <div>{b.incidentNo}</div>
                        {b.workOrderRef ? (
                          <div className="text-[11px] text-muted-foreground">{b.workOrderRef}</div>
                        ) : null}
                      </TableCell>
                      <TableCell className="font-medium">{getMachineName(b.machineId)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize ${severityStyles[b.severity]}`}>
                          {b.severity}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs text-xs text-muted-foreground">
                        {b.description}
                      </TableCell>
                      <TableCell>
                        {b.status === "resolved" ? (
                          <Badge
                            variant="outline"
                            className="border-success/30 bg-success/15 text-success"
                          >
                            Resolved
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-destructive/30 bg-destructive/10 text-destructive"
                          >
                            Open — DOWN
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {b.status !== "resolved" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => resolveBreakdown(b.id)}
                          >
                            <CheckCircle2 className="mr-1.5 size-3.5" />
                            Clear machine
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">Cleared</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <Card className="border-border/80 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Bell className="size-4 text-warning-foreground" />
                Mechanic Notifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {mechanicAlerts.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-md border p-3 text-xs ${
                    n.read ? "bg-muted/30 text-muted-foreground" : "border-destructive/30 bg-destructive/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-foreground">{n.title}</span>
                    {!n.read ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-[11px]"
                        onClick={() => markNotificationRead(n.id)}
                      >
                        Mark read
                      </Button>
                    ) : null}
                  </div>
                  <p className="mt-1 leading-relaxed">{n.body}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <BreakdownForm
        open={formOpen}
        onOpenChange={setFormOpen}
        machines={state.machines}
        onSubmit={reportBreakdown}
      />
    </div>
  );
}
