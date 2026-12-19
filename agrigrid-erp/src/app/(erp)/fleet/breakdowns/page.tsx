"use client";

import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { Bell, CheckCircle2, Siren, TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Stat, StatStrip } from "@/components/erp/stat";
import { BreakdownForm } from "@/features/fleet/components/breakdown-form";
import { FleetPageShell } from "@/features/fleet/components/fleet-page-shell";
import { FleetPanel } from "@/features/fleet/components/fleet-panel";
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
    <FleetPageShell
      title="Breakdowns"
      actions={
        <Button variant="destructive" onClick={() => setFormOpen(true)}>
          <Siren className="mr-1.5 size-4" />
          Report breakdown
        </Button>
      }
    >
      <StatStrip>
        <Stat
          compact
          icon={TriangleAlert}
          label="Open"
          value={String(openIncidents.length)}
          tone={openIncidents.length > 0 ? "danger" : "success"}
        />
        <Stat
          compact
          icon={Bell}
          label="Unread alerts"
          value={String(unreadAlerts)}
          tone={unreadAlerts > 0 ? "warning" : "default"}
        />
        <Stat compact label="Resolved" value={String(state.breakdowns.length - openIncidents.length)} />
      </StatStrip>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.6fr)]">
        <FleetPanel title="Incidents" flushBody>
          <ErpTable>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Machine</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Notes</TableHead>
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
                    <TableCell className="max-w-xs text-xs text-muted-foreground">{b.description}</TableCell>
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
                          Open
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {b.status !== "resolved" ? (
                        <Button size="sm" variant="outline" onClick={() => resolveBreakdown(b.id)}>
                          <CheckCircle2 className="mr-1.5 size-3.5" />
                          Clear
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ErpTable>
        </FleetPanel>

        <FleetPanel title="Mechanic alerts">
          {mechanicAlerts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No mechanic notifications.</p>
          ) : (
            <ul className="space-y-2">
              {mechanicAlerts.map((n) => (
                <li
                  key={n.id}
                  className={`rounded-xl border p-3 text-xs ${
                    n.read ? "border-border/60 bg-muted/30 text-muted-foreground" : "border-destructive/30 bg-destructive/5"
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
                        Read
                      </Button>
                    ) : null}
                  </div>
                  <p className="mt-1 leading-relaxed">{n.body}</p>
                </li>
              ))}
            </ul>
          )}
        </FleetPanel>
      </div>

      <BreakdownForm
        open={formOpen}
        onOpenChange={setFormOpen}
        machines={state.machines}
        onSubmit={reportBreakdown}
      />
    </FleetPageShell>
  );
}