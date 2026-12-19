"use client";

import * as React from "react";

import { PageHeader } from "@/components/erp/page-header";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FleetStatusCard } from "@/features/fleet/components/fleet-status-card";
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

  const handleAdjust = (e: React.FormEvent) => {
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
    const ok = adjustPartsStock(parsed.data);
    if (ok) {
      setTarget(null);
      setReason("");
      setError(null);
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Spare parts"
        description="Track consumables stock on hand, low-stock reorder badges, and every movement linked to maintenance or repairs."
        crumbs={[
          { label: "Operations", href: "/overview" },
          { label: "Fleet & assets" },
          { label: "Spare parts" },
        ]}
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <FleetStatusCard label="Total SKUs" count={state.spareParts.length} subtitle="Filters, oil, belts, tines" />
          <FleetStatusCard
            label="Low-stock alerts"
            count={lowCount}
            subtitle="At or below reorder threshold"
            tone={lowCount > 0 ? "warning" : "success"}
          />
          <FleetStatusCard
            label="Movements logged"
            count={state.inventoryMovements.length}
            subtitle="Restocks & maintenance issues"
          />
        </div>

        <Tabs defaultValue="stock" className="space-y-4">
          <TabsList>
            <TabsTrigger value="stock">Stock on hand ({state.spareParts.length})</TabsTrigger>
            <TabsTrigger value="movements">
              Movements ledger ({state.inventoryMovements.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="stock">
            <PartsStockTable
              parts={state.spareParts}
              onAdjust={(part) => {
                setTarget(part);
                setDelta("5");
                setReason("");
                setError(null);
              }}
            />
          </TabsContent>

          <TabsContent value="movements">
            <div className="overflow-x-auto rounded-lg border bg-card">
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
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={!!target} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Adjust Stock</DialogTitle>
            <DialogDescription>
              {target?.name} — currently {target?.quantityOnHand} {target?.unit}. Use negative
              values for repair consumption.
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
                placeholder="e.g. Restock from Indore supplier"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Apply adjustment</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
