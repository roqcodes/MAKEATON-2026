"use client";


import { ErpTable } from "@/components/erp/erp-table";
import { AlertTriangle, ArrowUpDown, CheckCircle2 } from "lucide-react";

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
import { isLowStock, type SparePart } from "@/lib/domain/fleet";

type PartsStockTableProps = {
  parts: SparePart[];
  onAdjust: (part: SparePart) => void;
};

export function PartsStockTable({ parts, onAdjust }: PartsStockTableProps) {
  return (
    <ErpTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>Part name</TableHead>
            <TableHead className="text-right">Stock on hand</TableHead>
            <TableHead className="text-right">Reorder level</TableHead>
            <TableHead>Health</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {parts.map((part) => {
            const low = isLowStock(part.quantityOnHand, part.reorderLevel);
            return (
              <TableRow key={part.id}>
                <TableCell className="font-mono text-xs">{part.sku}</TableCell>
                <TableCell className="font-medium">{part.name}</TableCell>
                <TableCell className="tabular-nums text-right font-semibold">
                  {part.quantityOnHand} {part.unit}
                </TableCell>
                <TableCell className="tabular-nums text-right text-muted-foreground">
                  {part.reorderLevel} {part.unit}
                </TableCell>
                <TableCell>
                  {low ? (
                    <Badge
                      variant="outline"
                      className="gap-1 border-warning/40 bg-warning/15 text-warning-foreground"
                    >
                      <AlertTriangle className="size-3" />
                      Low stock
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="gap-1 border-success/30 bg-success/15 text-success"
                    >
                      <CheckCircle2 className="size-3" />
                      Healthy
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" onClick={() => onAdjust(part)}>
                    <ArrowUpDown className="mr-1.5 size-3.5" />
                    Adjust stock
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </ErpTable>
  );
}
