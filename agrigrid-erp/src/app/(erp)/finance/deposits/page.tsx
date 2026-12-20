"use client";

import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { RotateCcw, ShieldAlert, Wallet } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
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
import {
  TableControlsBar,
  TablePagination,
  useTableControls,
  type FilterOption,
  type SortOption,
} from "@/components/erp/table-controls";
import { useFinance } from "@/features/finance/finance-store";
import { formatPaise, type FinanceDeposit } from "@/lib/domain/finance";

const DEPOSIT_FILTERS: FilterOption[] = [
  { value: "held", label: "Held" },
  { value: "pending_settlement", label: "Pending settlement" },
  { value: "partially_refunded", label: "Partially refunded" },
  { value: "refunded", label: "Refunded" },
  { value: "forfeited", label: "Forfeited" },
];

const DEPOSIT_SORTS: SortOption<FinanceDeposit>[] = [
  { value: "date", label: "Date", compare: (a, b) => a.createdAt.localeCompare(b.createdAt) },
  { value: "customer", label: "Customer", compare: (a, b) => a.customerName.localeCompare(b.customerName) },
  { value: "tool", label: "Tool", compare: (a, b) => a.toolName.localeCompare(b.toolName) },
  { value: "amount", label: "Held deposit", compare: (a, b) => a.amountPaise - b.amountPaise },
];

export default function DepositsPage() {
  const { state, settleDeposit } = useFinance();
  const depTable = useTableControls({
    items: state.deposits,
    searchText: (d) => `${d.toolRentalNo} ${d.customerName} ${d.toolName} ${d.status}`,
    filterValue: (d) => d.status,
    sortOptions: DEPOSIT_SORTS,
    defaultSort: "date",
  });
  const [target, setTarget] = React.useState<FinanceDeposit | null>(null);
  const [deductionInr, setDeductionInr] = React.useState("0");
  const [reason, setReason] = React.useState("");

  const totalHeld = state.deposits
    .filter((d) => d.status === "held" || d.status === "pending_settlement")
    .reduce((sum, d) => sum + d.amountPaise, 0);
  const totalDeducted = state.deposits.reduce((sum, d) => sum + d.deductedPaise, 0);
  const totalRefunded = state.deposits.reduce((sum, d) => sum + d.refundedPaise, 0);

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const ok = await settleDeposit({
      depositId: target.id,
      deductionInr: Number(deductionInr) || 0,
      reason,
    });
    if (ok) {
      setTarget(null);
      setDeductionInr("0");
      setReason("");
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Deposits & refunds"
        description="Settle held tool rental deposits, deductions, and refunds."
        crumbs={[{ label: "Finance" }, { label: "Deposits & refunds" }]}
      />

      <div className="erp-page-body">
        <StatStrip>
          <Stat compact icon={Wallet} tone="info" label="Currently held" value={formatPaise(totalHeld)} />
          <Stat compact icon={ShieldAlert} tone="danger" label="Total deducted" value={formatPaise(totalDeducted)} />
          <Stat compact icon={RotateCcw} tone="success" label="Total refunded" value={formatPaise(totalRefunded)} />
        </StatStrip>

        <TableControlsBar
          controls={depTable}
          placeholder="Search rental #, customer, tool…"
          filterLabel="Status"
          filterOptions={DEPOSIT_FILTERS}
          sortOptions={DEPOSIT_SORTS}
        />

        <ErpTable>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rental #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Tool</TableHead>
                <TableHead className="text-right">Held deposit</TableHead>
                <TableHead className="text-right">Deducted</TableHead>
                <TableHead className="text-right">Refunded</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {depTable.pageItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                    {depTable.hasActiveFilters
                      ? "No deposits match your search or filter."
                      : "No tool rental deposits recorded yet."}
                  </TableCell>
                </TableRow>
              ) : (
                depTable.pageItems.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-mono text-xs font-semibold">{d.toolRentalNo}</TableCell>
                    <TableCell className="font-medium">{d.customerName}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{d.toolName}</TableCell>
                    <TableCell className="tabular-nums text-right font-medium">{formatPaise(d.amountPaise)}</TableCell>
                    <TableCell className="tabular-nums text-right text-destructive">{formatPaise(d.deductedPaise)}</TableCell>
                    <TableCell className="tabular-nums text-right text-success">{formatPaise(d.refundedPaise)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {d.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {d.status === "held" || d.status === "pending_settlement" ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            setTarget(d);
                            setDeductionInr("0");
                            setReason("");
                          }}
                        >
                          Settle deposit
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Settled</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ErpTable>
        <TablePagination controls={depTable} />
      </div>

      <Dialog open={!!target} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Settle Deposit ({target?.toolRentalNo})</DialogTitle>
            <DialogDescription>
              Held deposit: {target ? formatPaise(target.amountPaise) : "₹0"}.
              Refund due: {target ? formatPaise(Math.max(0, target.amountPaise - Math.round((Number(deductionInr) || 0) * 100))) : "₹0"}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSettle} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="dep-ded">Deduction (INR)</Label>
              <Input
                id="dep-ded"
                type="number"
                min={0}
                value={deductionInr}
                onChange={(e) => setDeductionInr(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dep-reason">Reason</Label>
              <Input
                id="dep-reason"
                placeholder="e.g. Late return + nozzle replacement"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTarget(null)}>Cancel</Button>
              <Button type="submit">Confirm settlement</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
