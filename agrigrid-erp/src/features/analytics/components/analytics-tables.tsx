"use client";

import { ErpTable } from "@/components/erp/erp-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPaise } from "@/lib/domain/finance";
import type { Machine } from "@/lib/domain/fleet";
import type { MachinePnlRow, VillageReceivableRow } from "@/lib/services/analytics-service";

export function VillageReceivablesTable({ rows }: { rows: VillageReceivableRow[] }) {
  return (
    <ErpTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Village</TableHead>
            <TableHead className="text-right">Current</TableHead>
            <TableHead className="text-right">30d overdue</TableHead>
            <TableHead className="text-right">60d+ overdue</TableHead>
            <TableHead className="text-right">Harvest deferred</TableHead>
            <TableHead className="text-right">Total outstanding</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.villageName}>
              <TableCell className="font-medium">{r.villageName}</TableCell>
              <TableCell className="tabular-nums text-right text-xs">{formatPaise(r.currentPaise)}</TableCell>
              <TableCell className="tabular-nums text-right text-xs text-warning-foreground">
                {formatPaise(r.overdue30Paise)}
              </TableCell>
              <TableCell className="tabular-nums text-right text-xs text-destructive">
                {formatPaise(r.overdue60PlusPaise)}
              </TableCell>
              <TableCell className="tabular-nums text-right text-xs text-info">
                {formatPaise(r.harvestDeferredPaise)}
              </TableCell>
              <TableCell className="tabular-nums text-right font-semibold">
                {formatPaise(r.totalOutstandingPaise)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ErpTable>
  );
}

export function TopVillagesReceivablesTable({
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
    <ErpTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Village</TableHead>
            <TableHead className="text-right">Outstanding</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {top.map((r) => (
            <TableRow
              key={r.villageName}
              className={onSelectVillage ? "cursor-pointer" : undefined}
              onClick={() => onSelectVillage?.(r.villageName)}
            >
              <TableCell className="font-medium">{r.villageName}</TableCell>
              <TableCell className="tabular-nums text-right text-sm font-semibold">
                {formatPaise(r.totalOutstandingPaise)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ErpTable>
  );
}

export function MaintenanceDueTable({ machines }: { machines: Machine[] }) {
  if (machines.length === 0) {
    return <p className="text-xs text-muted-foreground">No machines due for service.</p>;
  }
  return (
    <ErpTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Machine</TableHead>
            <TableHead className="text-right">Engine hrs</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {machines.map((m) => (
            <TableRow key={m.id}>
              <TableCell className="font-medium">{m.name}</TableCell>
              <TableCell className="tabular-nums text-right text-sm text-warning-foreground">
                {m.engineHours.toLocaleString("en-IN")}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ErpTable>
  );
}

export function MachinePnlTable({ rows }: { rows: MachinePnlRow[] }) {
  return (
    <ErpTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Machine</TableHead>
            <TableHead>Category</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead className="text-right">Fuel</TableHead>
            <TableHead className="text-right">Maint. / Opex</TableHead>
            <TableHead className="text-right">EMI slice</TableHead>
            <TableHead className="text-right">Net margin</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.machineName}>
              <TableCell className="font-medium">{r.machineName}</TableCell>
              <TableCell className="text-xs capitalize text-muted-foreground">{r.category}</TableCell>
              <TableCell className="tabular-nums text-right text-success">
                {formatPaise(r.revenuePaise)}
              </TableCell>
              <TableCell className="tabular-nums text-right text-xs">
                {formatPaise(r.fuelCostPaise)}
              </TableCell>
              <TableCell className="tabular-nums text-right text-xs">
                {formatPaise(r.maintenanceCostPaise)}
              </TableCell>
              <TableCell className="tabular-nums text-right text-xs">
                {formatPaise(r.emiSlicePaise)}
              </TableCell>
              <TableCell
                className={`tabular-nums text-right font-semibold ${
                  r.netMarginPaise < 0 ? "text-destructive" : "text-success"
                }`}
              >
                {formatPaise(r.netMarginPaise)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ErpTable>
  );
}
