"use client";

import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { CheckCircle2, ClockAlert, PackagePlus, Undo2, XCircle } from "lucide-react";

import { Stat, StatStrip } from "@/components/erp/stat";
import {
  TableControlsBar,
  TablePagination,
  useTableControls,
  type FilterOption,
  type SortOption,
} from "@/components/erp/table-controls";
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
import { FleetPageShell } from "@/features/fleet/components/fleet-page-shell";
import { FleetPanel } from "@/features/fleet/components/fleet-panel";
import { ToolCheckoutWizard } from "@/features/fleet/components/tool-checkout-wizard";
import { useFleet } from "@/features/fleet/fleet-store";
import { formatHeldDeposits } from "@/features/fleet/lib/fleet-metrics";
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

const RENTAL_STATUS_FILTERS: FilterOption[] = [
  { value: "reserved", label: "Reserved" },
  { value: "checked_out", label: "Checked out" },
  { value: "overdue", label: "Overdue" },
  { value: "returned", label: "Returned" },
  { value: "lost", label: "Lost" },
  { value: "cancelled", label: "Cancelled" },
];

const RENTAL_SORTS: SortOption<ToolRental>[] = [
  { value: "due", label: "Due date", compare: (a, b) => a.dueBackAt.localeCompare(b.dueBackAt) },
  { value: "rentalNo", label: "Rental #", compare: (a, b) => a.rentalNo.localeCompare(b.rentalNo) },
  { value: "deposit", label: "Deposit", compare: (a, b) => a.depositInr - b.depositInr },
];

export default function ToolRentalsPage() {
  const { state, checkoutTool, approveReservedTool, cancelToolRental, returnTool, runOverdueCheck } =
    useFleet();
  const rentalsTable = useTableControls({
    items: state.toolRentals,
    searchText: (r) => {
      const tool = state.tools.find((t) => t.id === r.toolId)?.name ?? "";
      const cust = state.customers.find((c) => c.id === r.customerId)?.displayName ?? "";
      return `${r.rentalNo} ${tool} ${cust} ${r.status}`;
    },
    filterValue: (r) => r.status,
    sortOptions: RENTAL_SORTS,
    defaultSort: "due",
  });
  const [checkoutOpen, setCheckoutOpen] = React.useState(false);
  const [returnTarget, setReturnTarget] = React.useState<ToolRental | null>(null);

  const reservedCount = state.toolRentals.filter((r) => r.status === "reserved").length;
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
    <FleetPageShell
      title="Tool rentals"
      actions={
        <>
          <Button variant="outline" onClick={() => runOverdueCheck()}>
            <ClockAlert className="mr-1.5 size-4" />
            Overdue check
          </Button>
          <Button variant="harvest" onClick={() => setCheckoutOpen(true)}>
            <PackagePlus className="mr-1.5 size-4" />
            Checkout
          </Button>
        </>
      }
    >
      <StatStrip>
        <Stat
          compact
          label="Reserved requests"
          value={String(reservedCount)}
          tone={reservedCount > 0 ? "info" : "default"}
        />
        <Stat compact label="Active checkouts" value={String(activeCount)} />
        <Stat
          compact
          label="Overdue"
          value={String(overdueCount)}
          tone={overdueCount > 0 ? "danger" : "success"}
        />
        <Stat
          compact
          label="Deposits held"
          value={formatHeldDeposits(heldDepositTotal)}
          tone="warning"
        />
      </StatStrip>

      <div className="space-y-3">
        <TableControlsBar
          controls={rentalsTable}
          placeholder="Search rental #, customer, tool…"
          filterLabel="Status"
          filterOptions={RENTAL_STATUS_FILTERS}
          sortOptions={RENTAL_SORTS}
        />
        <FleetPanel title="Open and closed rentals" flushBody>
          <ErpTable>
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
                {rentalsTable.pageItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                      {rentalsTable.hasActiveFilters
                        ? "No tool rentals match your search or filter."
                        : "No tool rentals yet."}
                    </TableCell>
                  </TableRow>
                ) : (
                  rentalsTable.pageItems.map((r) => {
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
                          {r.status === "reserved" ? (
                            <div className="flex justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => approveReservedTool(r.id)}
                              >
                                <CheckCircle2 className="mr-1.5 size-3.5" />
                                Check out
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label="Cancel reservation"
                                onClick={() => cancelToolRental(r.id)}
                              >
                                <XCircle className="size-4 text-destructive" />
                              </Button>
                            </div>
                          ) : r.status === "checked_out" || r.status === "overdue" ? (
                            <Button size="sm" variant="outline" onClick={() => setReturnTarget(r)}>
                              <Undo2 className="mr-1.5 size-3.5" />
                              Return
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground capitalize">
                              {r.status.replace("_", " ")}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </ErpTable>
        </FleetPanel>
        <TablePagination controls={rentalsTable} />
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
    </FleetPageShell>
  );
}