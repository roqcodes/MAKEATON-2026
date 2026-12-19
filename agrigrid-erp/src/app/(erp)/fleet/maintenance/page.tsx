"use client";

import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { Wrench } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Stat, StatStrip } from "@/components/erp/stat";
import { FleetPageShell } from "@/features/fleet/components/fleet-page-shell";
import { FleetPanel } from "@/features/fleet/components/fleet-panel";
import { FleetTabTrigger, FleetTabsList } from "@/features/fleet/components/fleet-tabs";
import { MaintenanceDueTable } from "@/features/fleet/components/maintenance-due-table";
import { useFleet } from "@/features/fleet/fleet-store";
import {
  calculateMaintenanceDue,
  formatInr,
  type Machine,
  type MaintenanceSchedule,
} from "@/lib/domain/fleet";

export default function MaintenancePage() {
  const { state, completeMaintenance } = useFleet();
  const [target, setTarget] = React.useState<{
    schedule: MaintenanceSchedule;
    machine: Machine;
  } | null>(null);
  const [costInr, setCostInr] = React.useState("2500");
  const [sparePartId, setSparePartId] = React.useState("none");
  const [sparePartQty, setSparePartQty] = React.useState("1");
  const [notes, setNotes] = React.useState("");

  const dueCount = state.maintenanceSchedules.filter((s) => {
    const m = state.machines.find((x) => x.id === s.machineId);
    if (!m) return false;
    return calculateMaintenanceDue(m.engineHours, s.lastServiceEngineHours, s.intervalEngineHours)
      .isDue;
  }).length;

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const ok = await completeMaintenance({
      scheduleId: target.schedule.id,
      costInr: Number(costInr) || 0,
      sparePartId: sparePartId === "none" ? undefined : sparePartId,
      sparePartQty: sparePartId === "none" ? undefined : Number(sparePartQty) || 0,
      notes,
    });
    if (ok) {
      setTarget(null);
      setSparePartId("none");
      setNotes("");
    }
  };

  return (
    <FleetPageShell title="Maintenance">
      <StatStrip>
        <Stat compact icon={Wrench} label="Active schedules" value={String(state.maintenanceSchedules.length)} />
        <Stat
          compact
          label="Due now"
          value={String(dueCount)}
          tone={dueCount > 0 ? "danger" : "success"}
        />
        <Stat compact label="Completed" value={String(state.maintenanceWorkOrders.length)} />
      </StatStrip>

      <Tabs defaultValue="due" className="space-y-3">
        <FleetTabsList>
          <FleetTabTrigger value="due">Due ({state.maintenanceSchedules.length})</FleetTabTrigger>
          <FleetTabTrigger value="history">History ({state.maintenanceWorkOrders.length})</FleetTabTrigger>
        </FleetTabsList>

        <TabsContent value="due">
          <FleetPanel title="Due for service" flushBody>
            <MaintenanceDueTable
              schedules={state.maintenanceSchedules}
              machines={state.machines}
              onComplete={(schedule, machine) => setTarget({ schedule, machine })}
            />
          </FleetPanel>
        </TabsContent>

        <TabsContent value="history">
          <FleetPanel title="Completed services" flushBody>
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>WO ref</TableHead>
                    <TableHead>Machine</TableHead>
                    <TableHead>Task</TableHead>
                    <TableHead className="text-right">Hours</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead>Part</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.maintenanceWorkOrders.map((wo) => {
                    const m = state.machines.find((x) => x.id === wo.machineId);
                    const p = wo.sparePartId
                      ? state.spareParts.find((x) => x.id === wo.sparePartId)
                      : undefined;
                    return (
                      <TableRow key={wo.id}>
                        <TableCell className="font-mono text-xs font-medium">{wo.workOrderRef}</TableCell>
                        <TableCell>{m?.name ?? wo.machineId}</TableCell>
                        <TableCell>{wo.taskName}</TableCell>
                        <TableCell className="tabular-nums text-right">{wo.engineHoursAtService} h</TableCell>
                        <TableCell className="tabular-nums text-right">{formatInr(wo.costInr)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {p ? `${p.name} (×${wo.sparePartQty ?? 1})` : "—"}
                        </TableCell>
                        <TableCell className="tabular-nums text-xs">
                          {new Date(wo.performedAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ErpTable>
          </FleetPanel>
        </TabsContent>
      </Tabs>

      <Dialog open={!!target} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Complete service</DialogTitle>
            <DialogDescription>
              {target?.machine.name} — {target?.schedule.taskName} at {target?.machine.engineHours}{" "}
              engine hours.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleComplete} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="mwo-cost">Service cost (INR)</Label>
              <Input
                id="mwo-cost"
                type="number"
                min={0}
                step={50}
                value={costInr}
                onChange={(e) => setCostInr(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="mwo-part">Spare part (optional)</Label>
                <Select value={sparePartId} onValueChange={(v) => v && setSparePartId(v)}>
                  <SelectTrigger id="mwo-part">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {state.spareParts.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} ({p.quantityOnHand} {p.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="mwo-qty">Qty</Label>
                <Input
                  id="mwo-qty"
                  type="number"
                  min={1}
                  disabled={sparePartId === "none"}
                  value={sparePartQty}
                  onChange={(e) => setSparePartQty(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="mwo-notes">Notes</Label>
              <Textarea
                id="mwo-notes"
                rows={2}
                placeholder="Parts replaced, fluid levels, inspection checks."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="harvest">
                Mark complete
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </FleetPageShell>
  );
}