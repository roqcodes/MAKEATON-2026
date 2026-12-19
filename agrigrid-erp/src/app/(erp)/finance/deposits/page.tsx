"use client";


import { ErpTable } from "@/components/erp/erp-table";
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
import { useFinance } from "@/features/finance/finance-store";
import { formatPaise, type FinanceDeposit } from "@/lib/domain/finance";

export default function DepositsPage() {
  const { state, settleDeposit } = useFinance();
  const [target, setTarget] = React.useState<FinanceDeposit | null>(null);
  const [deductionInr, setDeductionInr] = React.useState("0");
  const [reason, setReason] = React.useState("");

  const handleSettle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const ok = settleDeposit({
      depositId: target.id,
      deductionInr: Number(deductionInr) || 0,
      reason,
    });
    if (ok) {
      setTarget(null);
      setReason("");
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Deposits & refunds"
        description="Settle held tool rental deposits from Phase 04: apply damage deductions and issue refund balances."
        crumbs={[{ label: "Finance" }, { label: "Deposits & refunds" }]}
      />

      <div className="flex-1 p-4 md:p-6">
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
              {state.deposits.map((d) => (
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
                          setDeductionInr("300");
                        }}
                      >
                        Settle deposit
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">Settled</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table></ErpTable>
      </div>

      <Dialog open={!!target} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Settle Deposit ({target?.toolRentalNo})</DialogTitle>
            <DialogDescription>
              Held: {target ? formatPaise(target.amountPaise) : "₹0"}. Refund = deposit − deductions.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSettle} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="dep-ded">Deduction (INR)</Label>
              <Input id="dep-ded" type="number" min={0} value={deductionInr} onChange={(e) => setDeductionInr(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dep-reason">Reason</Label>
              <Input id="dep-reason" placeholder="e.g. Late return + nozzle replacement" value={reason} onChange={(e) => setReason(e.target.value)} />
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
