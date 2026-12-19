"use client";


import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { Award, CalendarOff, UserPlus, Users } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { useOrchestration } from "@/features/orchestration/orchestration-store";
import { formatInr } from "@/lib/domain/fleet";
import type { OperatorRecord, OperatorSkill } from "@/lib/domain/orchestration";

const allSkills: OperatorSkill[] = [
  "seed-drill",
  "rotavator",
  "combine-certified",
  "straw-reaper",
  "night-shift",
];

export default function OperatorsPage() {
  const { state, addOperator, addOperatorLeave } = useOrchestration();
  const [addOpen, setAddOpen] = React.useState(false);
  const [leaveTarget, setLeaveTarget] = React.useState<OperatorRecord | null>(null);

  const [displayName, setDisplayName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [homeVillageId, setHomeVillageId] = React.useState(state.villages[0]?.id ?? "");
  const [hourlyRateInr, setHourlyRateInr] = React.useState("180");
  const [skills, setSkills] = React.useState<OperatorSkill[]>(["seed-drill"]);

  React.useEffect(() => {
    if (state.villages.length === 0) return;
    if (!state.villages.some((v) => v.id === homeVillageId)) {
      setHomeVillageId(state.villages[0]!.id);
    }
  }, [state.villages, homeVillageId]);

  const resolvedVillageId = state.villages.some((v) => v.id === homeVillageId)
    ? homeVillageId
    : (state.villages[0]?.id ?? "");
  const resolvedVillageName = state.villages.find((v) => v.id === resolvedVillageId)?.name;

  const [leaveStart, setLeaveStart] = React.useState("2026-12-22T00:00");
  const [leaveEnd, setLeaveEnd] = React.useState("2026-12-22T23:59");
  const [leaveReason, setLeaveReason] = React.useState("Sick leave");

  const getVillageName = (id: string) => state.villages.find((v) => v.id === id)?.name ?? id;

  const toggleSkill = (skill: OperatorSkill) => {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (skills.length === 0 || !resolvedVillageId) return;
    const ok = await addOperator({
      displayName,
      phone,
      homeVillageId: resolvedVillageId,
      hourlyRateInr: Number(hourlyRateInr) || 180,
      skills,
    });
    if (ok) {
      setDisplayName("");
      setPhone("");
      setSkills(["seed-drill"]);
      setAddOpen(false);
    }
  };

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
        description="Operator roster, certification skills, unavailability/leave blocks, and upcoming assignment summaries."
        crumbs={[
          { label: "Workforce", href: "/operators" },
          { label: "Operators" },
        ]}
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <UserPlus className="mr-1.5 size-4" />
            Add operator
          </Button>
        }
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

      {/* Add Operator Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Operator</DialogTitle>
            <DialogDescription>Register an operator with certified equipment skills.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="op-name">Full name</Label>
              <Input
                id="op-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="op-phone">Phone</Label>
                <Input
                  id="op-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="op-rate">Rate (INR/hr)</Label>
                <Input
                  id="op-rate"
                  type="number"
                  min={50}
                  value={hourlyRateInr}
                  onChange={(e) => setHourlyRateInr(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="op-village">Home village</Label>
              <Select
                value={resolvedVillageId}
                onValueChange={(v) => v && setHomeVillageId(v)}
                disabled={state.villages.length === 0}
              >
                <SelectTrigger id="op-village" className="w-full">
                  <SelectValue placeholder="Select village">
                    {resolvedVillageName}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {state.villages.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {state.villages.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Add a village first before registering an operator.
                </p>
              ) : null}
            </div>
            <div className="grid gap-2">
              <Label>Skills</Label>
              <div className="grid grid-cols-2 gap-2 rounded-md border p-3">
                {allSkills.map((skill) => (
                  <label key={skill} className="flex cursor-pointer items-center gap-2 text-xs">
                    <Checkbox
                      checked={skills.includes(skill)}
                      onCheckedChange={() => toggleSkill(skill)}
                    />
                    <span className="capitalize">{skill.replace("-", " ")}</span>
                  </label>
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!resolvedVillageId || skills.length === 0}>
                Save operator
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
