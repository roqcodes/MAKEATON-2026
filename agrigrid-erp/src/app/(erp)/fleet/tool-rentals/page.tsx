"use client";

import * as React from "react";
import { ClockAlert, PackagePlus, Undo2 } from "lucide-react";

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
import { ConditionReportForm } from "@/features/fleet/components/condition-report-form";
import { FleetStatusCard } from "@/features/fleet/components/fleet-status-card";
import { ToolCheckoutWizard } from "@/features/fleet/components/tool-checkout-wizard";
import { useFleet } from "@/features/fleet/fleet-store";
import { formatInr, type ToolRental } from "@/lib/domain/fleet";
import type { ToolRentalStatus } from "@/lib/domain/status";

const rentalBadgeStyles: Record<ToolRentalStatus, string> = {
  reserved: "bg-info/15 text-info border-info/30",
  checked_out: "bg-primary/10 text-primary border-primary/20",
  overdue: "bg-destructive/10 text-destructive border-destructive/30",
  returned: "bg-success/15 text-success border-success/30",
  lost: "bg-destructive/20 text-destructive border-destructive/40",
  cancelled: "bg-muted text-muted-foreground",
};

export default function ToolRentalsPage() {
  const { state, checkoutTool, returnTool, runOverdueCheck } = useFleet();
  const [checkoutOpen, setCheckoutOpen] = React.useState(false);
  const [returnTarget, setReturnTarget] = React.useState<ToolRental | null>(null);

  const activeCount = state.toolRentals.filter((r) => r.status === "checked_out").length;
  const overdueCount = state.toolRentals.filter((r) => r.status === "overdue").length;
  const heldDepositTotal = state.deposits
    .filter((d) => d.status === "held" || d.status === "pending_settlement")
    .reduce((sum, d) => sum + d.amountInr, 0);

  const getToolName = (id: string) => state.tools.find((t) => t.id === id)?.name ?? id;
  const getCustomerName = (id: string) =>
    state.customers.find((c) => c.id === id)?.displayName ?? id;
  const getDeposit = (rentalId: string) =>
    state.deposits.find((d) => d.toolRentalId === rentalId);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Tool rentals"
        description="Check out small tools with held deposits, run overdue detection, and record return condition reports with damage codes (settlement completes in Phase 05)."
        crumbs={[
          { label: "Operations", href: "/overview" },
          { label: "Fleet & assets" },
          { label: "Tool rentals" },
        ]}
        actions={
          <>
            <Button variant="outline" onClick={() => runOverdueCheck()}>
              <ClockAlert className="mr-1.5 size-4" />
              Run overdue check
            </Button>
            <Button onClick={() => setCheckoutOpen(true)}>
              <PackagePlus className="mr-1.5 size-4" />
              Checkout tool
            </Button>
          </>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <FleetStatusCard
            label="Active checkouts"
            count={activeCount}
            subtitle="Within due date"
          />
          <FleetStatusCard
            label="Overdue rentals"
            count={overdueCount}
            subtitle="Notification triggered"
            tone={overdueCount > 0 ? "danger" : "success"}
          />
          <FleetStatusCard
            label="Deposits held (INR)"
            count={heldDepositTotal}
            subtitle="Pending settlement in Phase 05"
            tone="warning"
          />
        </div>

        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rental #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Tool</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead className="text-right">Deposit</TableHead>
                <TableHead>Deposit status</TableHead>
                <TableHead>Rental status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.toolRentals.map((r) => {
                const dep = getDeposit(r.id);
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs font-medium">{r.rentalNo}</TableCell>
                    <TableCell>{getCustomerName(r.customerId)}</TableCell>
                    <TableCell>{getToolName(r.toolId)}</TableCell>
                    <TableCell className="tabular-nums text-xs">
                      {new Date(r.dueBackAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </TableCell>
                    <TableCell className="tabular-nums text-right font-medium">
                      {formatInr(r.depositInr)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5 text-xs">
                        <span className="capitalize">{(dep?.status ?? "held").replace("_", " ")}</span>
                        {dep && dep.deductedInr > 0 ? (
                          <span className="text-destructive">
                            Deduct: {formatInr(dep.deductedInr)}
                            {dep.customerBalanceDueInr > 0
                              ? ` (due ${formatInr(dep.customerBalanceDueInr)})`
                              : ""}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`capitalize ${rentalBadgeStyles[r.status]}`}
                      >
                        {r.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {r.status === "checked_out" || r.status === "overdue" ? (
                        <Button size="sm" variant="outline" onClick={() => setReturnTarget(r)}>
                          <Undo2 className="mr-1.5 size-3.5" />
                          Return tool
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Closed</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <ToolCheckoutWizard
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        customers={state.customers}
        tools={state.tools}
        onSubmit={checkoutTool}
      />

      <ConditionReportForm
        open={!!returnTarget}
        onOpenChange={(open) => !open && setReturnTarget(null)}
        rental={returnTarget}
        toolName={returnTarget ? getToolName(returnTarget.toolId) : ""}
        onSubmit={returnTool}
      />
    </div>
  );
}
