"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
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
import { FleetStatusCard } from "@/features/fleet/components/fleet-status-card";
import { useFleet } from "@/features/fleet/fleet-store";
import { formatInr } from "@/lib/domain/fleet";

export default function ToolsPage() {
  const { state } = useFleet();
  const totalUnits = state.tools.reduce((sum, t) => sum + t.qtyTotal, 0);
  const availableUnits = state.tools.reduce((sum, t) => sum + t.qtyAvailable, 0);
  const rentedUnits = totalUnits - availableUnits;

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Small tools"
        description="Inventory of sprayers and water pumps with live SKU availability, daily hire rates, and standard deposit amounts."
        crumbs={[
          { label: "Operations", href: "/overview" },
          { label: "Fleet & assets" },
          { label: "Small tools" },
        ]}
        actions={
          <Button render={<Link href="/fleet/tool-rentals" />}>
            Go to tool rentals
            <ArrowRight className="ml-1.5 size-4" />
          </Button>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <FleetStatusCard label="Total tool units" count={totalUnits} subtitle={`${state.tools.length} SKUs`} />
          <FleetStatusCard
            label="Available now"
            count={availableUnits}
            subtitle="Ready for checkout"
            tone="success"
          />
          <FleetStatusCard
            label="Currently rented out"
            count={rentedUnits}
            subtitle="Tracked under tool rentals"
            tone={rentedUnits > 0 ? "warning" : "default"}
          />
        </div>

        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Tool name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Qty total</TableHead>
                <TableHead className="text-right">Qty available</TableHead>
                <TableHead className="text-right">Daily rate</TableHead>
                <TableHead className="text-right">Deposit</TableHead>
                <TableHead>Availability</TableHead>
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
        </div>
      </div>
    </div>
  );
}
