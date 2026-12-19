"use client";


import { ErpTable } from "@/components/erp/erp-table";
import { AlertTriangle, Check, Lock } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
  isPairInMatrix,
  type CompatibilityPair,
  type Implement,
  type Machine,
} from "@/lib/domain/fleet";
import { cn } from "@/lib/utils";

type CompatibilityMatrixProps = {
  machines: Machine[];
  implementsList: Implement[];
  matrix: CompatibilityPair[];
  onToggle: (machineId: string, implementId: string) => void;
};

export function CompatibilityMatrix({
  machines,
  implementsList,
  matrix,
  onToggle,
}: CompatibilityMatrixProps) {
  return (
    <div className="space-y-4">
      <Alert className="border-warning/30 bg-warning/10">
        <AlertTriangle className="size-4 text-warning-foreground" />
        <AlertTitle className="text-sm font-medium">Compatibility Guard Active</AlertTitle>
        <AlertDescription className="text-xs text-muted-foreground">
          Combines and self-propelled straw reapers are hard-blocked from pairing with
          tractor-mounted seed drills. Changes here immediately govern Phase 02 scheduling checks.
        </AlertDescription>
      </Alert>

      <ErpTable>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[200px]">Machine</TableHead>
              <TableHead className="min-w-[110px]">Category</TableHead>
              {implementsList.map((imp) => (
                <TableHead key={imp.id} className="text-center">
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-xs font-semibold">{imp.name.replace("Seed Drill ", "")}</span>
                    <span className="text-[10px] font-normal text-muted-foreground">
                      {imp.category.replace("_", " ")}
                    </span>
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {machines.map((machine) => {
              const isTractor = machine.category === "tractor";
              return (
                <TableRow key={machine.id}>
                  <TableCell className="font-medium">{machine.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {machine.category.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  {implementsList.map((imp) => {
                    const compatible = isPairInMatrix(machine.id, imp.id, matrix);
                    if (!isTractor) {
                      return (
                        <TableCell key={imp.id} className="text-center">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => onToggle(machine.id, imp.id)}
                            title="Blocked: non-tractor cannot tow seed drills"
                            className="h-8 w-8 p-0 text-muted-foreground/60 hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Lock className="size-3.5" />
                            <span className="sr-only">Blocked pair</span>
                          </Button>
                        </TableCell>
                      );
                    }
                    return (
                      <TableCell key={imp.id} className="text-center">
                        <Button
                          type="button"
                          size="sm"
                          variant={compatible ? "default" : "outline"}
                          onClick={() => onToggle(machine.id, imp.id)}
                          className={cn(
                            "h-8 w-8 p-0",
                            compatible
                              ? "bg-success text-white hover:bg-success/90"
                              : "text-muted-foreground",
                          )}
                          aria-label={`${machine.name} with ${imp.name}: ${compatible ? "compatible" : "incompatible"}`}
                        >
                          {compatible ? <Check className="size-3.5" /> : <span className="text-xs">—</span>}
                        </Button>
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table></ErpTable>
    </div>
  );
}
