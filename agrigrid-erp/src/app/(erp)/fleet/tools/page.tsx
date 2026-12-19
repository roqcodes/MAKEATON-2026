"use client";

import Link from "next/link";
import { ArrowRight, Hammer } from "lucide-react";

import { ErpTable } from "@/components/erp/erp-table";
import { Stat, StatStrip } from "@/components/erp/stat";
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
import { FleetPageShell } from "@/features/fleet/components/fleet-page-shell";
import { FleetPanel } from "@/features/fleet/components/fleet-panel";
import { useFleet } from "@/features/fleet/fleet-store";
import { formatInr } from "@/lib/domain/fleet";

export default function ToolsPage() {
  const { state } = useFleet();
  const totalUnits = state.tools.reduce((sum, t) => sum + t.qtyTotal, 0);
  const availableUnits = state.tools.reduce((sum, t) => sum + t.qtyAvailable, 0);
  const rentedUnits = totalUnits - availableUnits;

  return (
    <FleetPageShell
      title="Small tools"
      actions={
        <Button variant="harvest" nativeButton={false} render={<Link href="/fleet/tool-rentals" />}>
          Rentals
          <ArrowRight className="ml-1.5 size-4" />
        </Button>
      }
    >
      <StatStrip>
        <Stat compact icon={Hammer} label="Total units" value={String(totalUnits)} />
        <Stat compact label="Available" value={String(availableUnits)} tone="success" />
        <Stat
          compact
          label="Out on rental"
          value={String(rentedUnits)}
          tone={rentedUnits > 0 ? "warning" : "default"}
        />
      </StatStrip>

      <FleetPanel title="Tool catalogue" flushBody>
        <ErpTable>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead className="text-right">Daily rate</TableHead>
                <TableHead className="text-right">Deposit</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.tools.map((tool) => {
                const ratio = tool.qtyTotal > 0 ? tool.qtyAvailable / tool.qtyTotal : 0;
                return (
                  <TableRow key={tool.id}>
                    <TableCell className="font-mono text-xs">{tool.sku}</TableCell>
                    <TableCell className="font-medium">{tool.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {tool.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums text-right">{tool.qtyTotal}</TableCell>
                    <TableCell className="tabular-nums text-right font-semibold">
                      {tool.qtyAvailable}
                    </TableCell>
                    <TableCell className="tabular-nums text-right">
                      {formatInr(tool.dailyRateInr)}
                    </TableCell>
                    <TableCell className="tabular-nums text-right">
                      {formatInr(tool.defaultDepositInr)}
                    </TableCell>
                    <TableCell>
                      {tool.qtyAvailable === 0 ? (
                        <Badge
                          variant="outline"
                          className="border-destructive/30 bg-destructive/10 text-destructive"
                        >
                          All out
                        </Badge>
                      ) : ratio <= 0.5 ? (
                        <Badge
                          variant="outline"
                          className="border-warning/40 bg-warning/15 text-warning-foreground"
                        >
                          Limited
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-success/30 bg-success/15 text-success"
                        >
                          In stock
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </ErpTable>
      </FleetPanel>
    </FleetPageShell>
  );
}