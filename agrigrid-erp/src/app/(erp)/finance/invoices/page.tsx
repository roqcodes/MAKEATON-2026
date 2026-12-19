"use client";

import * as React from "react";
import { Eye, FileCheck2 } from "lucide-react";

import { MetricCard } from "@/components/erp/metric-card";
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
import { ConsolidatedStatementView } from "@/features/finance/components/consolidated-statement-view";
import { useFinance } from "@/features/finance/finance-store";
import {
  formatPaise,
  invoiceOutstandingPaise,
  type Invoice,
  type InvoiceStatus,
} from "@/lib/domain/finance";

const invStyles: Record<InvoiceStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  issued: "bg-info/15 text-info border-info/30",
  partially_paid: "bg-warning/15 text-warning-foreground border-warning/30",
  paid: "bg-success/15 text-success border-success/30",
  void: "bg-muted text-muted-foreground",
  written_off: "bg-destructive/10 text-destructive border-destructive/30",
};

export default function InvoicesPage() {
  const { state, issueInvoice } = useFinance();
  const [selected, setSelected] = React.useState<Invoice | null>(null);

  const totalBilled = state.invoices.reduce((sum, i) => sum + i.totalPaise, 0);
  const totalCollected = state.invoices.reduce((sum, i) => sum + i.paidPaise, 0);
  const totalOutstanding = state.invoices.reduce((sum, i) => sum + invoiceOutstandingPaise(i), 0);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Invoices"
        description="Consolidated farmer statements and zero-rated (0% GST) farm hire invoices with immutable tax snapshots."
        crumbs={[
          { label: "Finance" },
          { label: "Invoices" },
        ]}
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <MetricCard label="Total billed" value={formatPaise(totalBilled)} hint="Kharif 2026 (0% GST)" />
          <MetricCard label="Collected" value={formatPaise(totalCollected)} hint="Cash / UPI allocated" />
          <MetricCard label="Outstanding" value={formatPaise(totalOutstanding)} hint="Receivables across villages" />
        </div>

        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Lines</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.invoices.map((inv) => {
                const bal = invoiceOutstandingPaise(inv);
                return (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      <div>{inv.invoiceNo}</div>
                      {inv.isConsolidated ? (
                        <span className="text-[10px] font-sans text-info">Consolidated</span>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{inv.customerName}</div>
                      <div className="text-xs text-muted-foreground">{inv.villageName}</div>
                    </TableCell>
                    <TableCell className="text-xs">{inv.lines.length} line(s)</TableCell>
                    <TableCell className="tabular-nums text-right font-semibold">
                      {formatPaise(inv.totalPaise)}
                    </TableCell>
                    <TableCell className="tabular-nums text-right text-success">
                      {formatPaise(inv.paidPaise)}
                    </TableCell>
                    <TableCell className="tabular-nums text-right font-medium text-destructive">
                      {formatPaise(bal)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`capitalize ${invStyles[inv.status]}`}>
                        {inv.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => setSelected(inv)}>
                          <Eye className="mr-1 size-3.5" />
                          View
                        </Button>
                        {inv.status === "draft" ? (
                          <Button size="sm" onClick={() => issueInvoice(inv.id)}>
                            <FileCheck2 className="mr-1 size-3.5" />
                            Issue
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <ConsolidatedStatementView
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        invoice={selected}
      />
    </div>
  );
}
