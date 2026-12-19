"use client";


import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { Award, CalendarOff, Users } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useOrchestration } from "@/features/orchestration/orchestration-store";
import { formatInr } from "@/lib/domain/fleet";
import type { OperatorRecord } from "@/lib/domain/orchestration";

export default function OperatorsPage() {
  const { state, addOperatorLeave } = useOrchestration();
  const [leaveTarget, setLeaveTarget] = React.useState<OperatorRecord | null>(null);

  const [leaveStart, setLeaveStart] = React.useState("2026-12-22T00:00");
  const [leaveEnd, setLeaveEnd] = React.useState("2026-12-22T23:59");
  const [leaveReason, setLeaveReason] = React.useState("Sick leave");

  const getVillageName = (id: string) => state.villages.find((v) => v.id === id)?.name ?? id;

  const handleLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveTarget) return;
    const ok = await addOperatorLeave({
      operatorId: leaveTarget.id,
      startsAt: new Date(leaveStart).toISOString(),
      endsAt: new Date(leaveEnd).toISOString(),
      reason: leaveReason,
    });
    if (ok) setLeaveTarget(null);
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Operators"
        description="Operator roster synced from Staff onboarding, with certification skills, unavailability blocks, and upcoming assignment summaries."
        crumbs={[
          { label: "Workforce", href: "/operators" },
          { label: "Operators" },
        ]}
      />

      <div className="erp-page-body">
        <StatStrip>
          <Stat compact icon={Users} label="Active operators" value={String(state.operators.length)} />
          <Stat
            compact
            icon={Award}
            tone="success"
            label="Combine-certified"
            value={String(state.operators.filter((o) => o.skills.includes("combine-certified")).length)}
          />
          <Stat compact icon={CalendarOff} tone="warning" label="On leave" value={String(state.operatorUnavailability.length)} />
        </StatStrip>

        <ErpTable>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Operator</TableHead>
                <TableHead>Home village</TableHead>
                <TableHead>Skills</TableHead>
                <TableHead className="text-right">Rate / hr</TableHead>
                <TableHead className="text-right">Assigned jobs</TableHead>
                <TableHead>Unavailability</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.operators.map((op) => {
                const jobCount = state.reservations.filter((r) => r.operatorId === op.id).length;
                const leaves = state.operatorUnavailability.filter((u) => u.operatorId === op.id);
                return (
                  <TableRow key={op.id}>
                    <TableCell>
                      <div className="font-medium">{op.displayName}</div>
                      <div className="font-mono text-xs text-muted-foreground">{op.phone}</div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {getVillageName(op.homeVillageId)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {op.skills.map((s) => (
                          <Badge key={s} variant="outline" className="text-[11px] capitalize">
                            {s.replace("-", " ")}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums text-right">
                      {formatInr(op.hourlyRateInr)}
                    </TableCell>
                    <TableCell className="tabular-nums text-right font-semibold">
                      {jobCount}
                    </TableCell>
                    <TableCell>
                      {leaves.length === 0 ? (
                        <span className="text-xs text-success">Available</span>
                      ) : (
                        <div className="space-y-1">
                          {leaves.map((l) => (
                            <Badge
                              key={l.id}
                              variant="outline"
                              className="border-warning/40 bg-warning/15 text-[10px] text-warning-foreground"
                            >
                              {new Date(l.startsAt).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                              })}
                              : {l.reason}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setLeaveTarget(op)}
                      >
                        <CalendarOff className="mr-1.5 size-3.5" />
                        Mark leave
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table></ErpTable>
      </div>

      {/* Mark Unavailable Dialog */}
      <Dialog open={!!leaveTarget} onOpenChange={(open) => !open && setLeaveTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Mark Unavailable ({leaveTarget?.displayName})</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleLeave} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="lv-start">From</Label>
              <Input
                id="lv-start"
                type="datetime-local"
                value={leaveStart}
                onChange={(e) => setLeaveStart(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="lv-end">To</Label>
              <Input
                id="lv-end"
                type="datetime-local"
                value={leaveEnd}
                onChange={(e) => setLeaveEnd(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="lv-reason">Reason</Label>
              <Input
                id="lv-reason"
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLeaveTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Save block</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
