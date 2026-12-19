"use client";


import { ErpTable } from "@/components/erp/erp-table";
import { AlertTriangle, CheckCircle2, Wrench } from "lucide-react";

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
import {
  calculateMaintenanceDue,
  type Machine,
  type MaintenanceSchedule,
} from "@/lib/domain/fleet";
import { cn } from "@/lib/utils";

type MaintenanceDueTableProps = {
  schedules: MaintenanceSchedule[];
  machines: Machine[];
  onComplete: (schedule: MaintenanceSchedule, machine: Machine) => void;
};

export function MaintenanceDueTable({
  schedules,
  machines,
  onComplete,
}: MaintenanceDueTableProps) {
  const rows = schedules
    .map((schedule) => {
      const machine = machines.find((m) => m.id === schedule.machineId);
      if (!machine) return null;
      const calc = calculateMaintenanceDue(
        machine.engineHours,
        schedule.lastServiceEngineHours,
        schedule.intervalEngineHours,
      );
      return { schedule, machine, calc };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .sort((a, b) => Number(b.calc.isDue) - Number(a.calc.isDue) || b.calc.progressPct - a.calc.progressPct);

  return (
    <ErpTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Machine</TableHead>
            <TableHead>Service Task</TableHead>
            <TableHead className="text-right">Current hrs</TableHead>
            <TableHead className="text-right">Last service</TableHead>
            <TableHead className="text-right">Interval</TableHead>
            <TableHead className="min-w-[160px]">Engine-hour progress</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ schedule, machine, calc }) => (
            <TableRow key={schedule.id}>
              <TableCell className="font-medium">
                <div>{machine.name}</div>
                <div className="text-xs text-muted-foreground">{machine.registrationNo}</div>
              </TableCell>
              <TableCell>{schedule.taskName}</TableCell>
              <TableCell className="tabular-nums text-right">{machine.engineHours} h</TableCell>
              <TableCell className="tabular-nums text-right">
                {schedule.lastServiceEngineHours} h
              </TableCell>
              <TableCell className="tabular-nums text-right">
                {schedule.intervalEngineHours} h
              </TableCell>
              <TableCell>
                <div className="flex flex-col gap-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full transition-all",
                        calc.isDue
                          ? "bg-destructive"
                          : calc.progressPct >= 80
                            ? "bg-warning"
                            : "bg-success",
                      )}
                      style={{ width: `${calc.progressPct}%` }}
                    />
                  </div>
                  <span className="tabular-nums text-[11px] text-muted-foreground">
                    {calc.isDue
                      ? `Overdue by ${calc.overdueBy} hrs`
                      : `${calc.hoursRemaining} hrs remaining`}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                {calc.isDue ? (
                  <Badge
                    variant="outline"
                    className="gap-1 border-destructive/30 bg-destructive/10 text-destructive"
                  >
                    <AlertTriangle className="size-3" />
                    Due now
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="gap-1 border-success/30 bg-success/15 text-success"
                  >
                    <CheckCircle2 className="size-3" />
                    OK
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  size="sm"
                  variant={calc.isDue ? "default" : "outline"}
                  onClick={() => onComplete(schedule, machine)}
                >
                  <Wrench className="mr-1.5 size-3.5" />
                  Complete WO
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ErpTable>
  );
}
