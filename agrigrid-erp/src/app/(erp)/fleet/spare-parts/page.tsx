"use client";

import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { Boxes } from "lucide-react";

import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FleetPageShell } from "@/features/fleet/components/fleet-page-shell";
import { FleetPanel } from "@/features/fleet/components/fleet-panel";
import { FleetTabTrigger, FleetTabsList } from "@/features/fleet/components/fleet-tabs";
import { PartsStockTable } from "@/features/fleet/components/parts-stock-table";
import { useFleet } from "@/features/fleet/fleet-store";
import { isLowStock, type SparePart } from "@/lib/domain/fleet";
import { adjustPartsStockSchema } from "@/lib/validation/fleet";

export default function SparePartsPage() {
  const { state, adjustPartsStock } = useFleet();
  const [target, setTarget] = React.useState<SparePart | null>(null);
  const [delta, setDelta] = React.useState("5");
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const lowCount = state.spareParts.filter((p) =>
    isLowStock(p.quantityOnHand, p.reorderLevel),
  ).length;

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const parsed = adjustPartsStockSchema.safeParse({
      sparePartId: target.id,
      quantityDelta: Number(delta),
      reason,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check adjustment values.");
      return;
    }
    const ok = await adjustPartsStock(parsed.data);
    if (ok) {
      setTarget(null);
      setReason("");
      setError(null);
    }
  };

  return (
    <FleetPageShell title="Spare parts">
      <StatStrip>
        <Stat compact icon={Boxes} label="SKUs" value={String(state.spareParts.length)} />
        <Stat
          compact
          label="Low stock"
          value={String(lowCount)}
          tone={lowCount > 0 ? "warning" : "success"}
        />
        <Stat compact label="Movements" value={String(state.inventoryMovements.length)} />
      </StatStrip>

      <Tabs defaultValue="stock" className="space-y-3">
        <FleetTabsList>
          <FleetTabTrigger value="stock">Stock ({state.spareParts.length})</FleetTabTrigger>
          <FleetTabTrigger value="movements">
            Ledger ({state.inventoryMovements.length})
          </FleetTabTrigger>
        </FleetTabsList>

        <TabsContent value="stock">
          <FleetPanel flushBody>
            <PartsStockTable
              parts={state.spareParts}
              onAdjust={(part) => {
                setTarget(part);
                setDelta("5");
                setReason("");
                setError(null);
              }}
            />
          </FleetPanel>
        </TabsContent>

        <TabsContent value="movements">
          <FleetPanel title="Inventory movements" flushBody>
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Part</TableHead>
                    <TableHead className="text-right">Delta</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.inventoryMovements.map((mv) => {
                    const part = state.spareParts.find((p) => p.id === mv.sparePartId);
                    return (
                      <TableRow key={mv.id}>
                        <TableCell className="font-medium">{part?.name ?? mv.sparePartId}</TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant="outline"
                            className={
                              mv.quantityDelta > 0
                                ? "border-success/30 bg-success/15 text-success"
                                : "border-destructive/30 bg-destructive/10 text-destructive"
                            }
                          >
                            {mv.quantityDelta > 0 ? `+${mv.quantityDelta}` : mv.quantityDelta}{" "}
                            {part?.unit ?? ""}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{mv.reason}</TableCell>
                        <TableCell className="tabular-nums text-xs">
                          {new Date(mv.createdAt).toLocaleDateString("en-IN", {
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
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Adjust stock</DialogTitle>
            <DialogDescription>
              {target?.name} — currently {target?.quantityOnHand} {target?.unit}. Use negative
              values for consumption.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdjust} className="grid gap-4 py-2">
            {error ? (
              <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            ) : null}
            <div className="grid gap-1.5">
              <Label htmlFor="adj-delta">Quantity delta</Label>
              <Input
                id="adj-delta"
                type="number"
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="adj-reason">Reason</Label>
              <Input
                id="adj-reason"
                placeholder="e.g. Restock from supplier"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="harvest">
                Apply
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </FleetPageShell>
  );
}