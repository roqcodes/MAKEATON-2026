"use client";


import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { Banknote, Eye, FileCheck2, FileText, IndianRupee, Pencil } from "lucide-react";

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
  const { state, issueInvoice, updateInvoiceLine } = useFinance();
  const [selected, setSelected] = React.useState<Invoice | null>(null);
  const [editing, setEditing] = React.useState<Invoice | null>(null);
  const [draftLines, setDraftLines] = React.useState<Record<string, { qty: string; rate: string }>>({});
  const [savingDraft, setSavingDraft] = React.useState(false);

  const openEditDraft = (inv: Invoice) => {
    const initial: Record<string, { qty: string; rate: string }> = {};
    for (const line of inv.lines) {
      initial[line.id] = {
        qty: String(line.quantityHundredths / 100),
        rate: String(line.unitPricePaise / 100),
      };
    }
    setDraftLines(initial);
    setEditing(inv);
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingDraft(true);
    let allOk = true;
    for (const line of editing.lines) {
      const vals = draftLines[line.id];
      if (!vals) continue;
      const ok = await updateInvoiceLine({
        invoiceId: editing.id,
        lineId: line.id,
        quantity: Number(vals.qty),
        unitPriceInr: Number(vals.rate),
      });
      if (!ok) {
        allOk = false;
        break;
      }
    }
    setSavingDraft(false);
    if (allOk) setEditing(null);
  };

  const totalBilled = state.invoices.reduce((sum, i) => sum + i.totalPaise, 0);
  const totalCollected = state.invoices.reduce((sum, i) => sum + i.paidPaise, 0);
  const totalOutstanding = state.invoices.reduce((sum, i) => sum + invoiceOutstandingPaise(i), 0);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Invoices"
        description="Farmer invoices and consolidated statements."
        crumbs={[
          { label: "Finance" },
          { label: "Invoices" },
        ]}
      />

      <div className="erp-page-body">
        <StatStrip>
          <Stat compact icon={FileText} label="Total billed" value={formatPaise(totalBilled)} />
          <Stat compact icon={Banknote} tone="success" label="Collected" value={formatPaise(totalCollected)} />
          <Stat compact icon={IndianRupee} tone="warning" label="Outstanding" value={formatPaise(totalOutstanding)} />
        </StatStrip>

        <ErpTable>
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
                          <>
                            <Button size="sm" variant="outline" onClick={() => openEditDraft(inv)}>
                              <Pencil className="mr-1 size-3.5" />
                              Edit
                            </Button>
                            <Button size="sm" onClick={() => issueInvoice(inv.id)}>
                              <FileCheck2 className="mr-1 size-3.5" />
                              Issue
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table></ErpTable>
      </div>

      <ConsolidatedStatementView
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        invoice={selected}
      />

      <Dialog open={!!editing} onOpenChange={(open) => !open && !savingDraft && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit draft invoice {editing?.invoiceNo}</DialogTitle>
            <DialogDescription>
              Update line quantity or unit rate (₹) before issuing this invoice.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveDraft} className="space-y-4 py-2">
            {editing?.lines.map((line) => {
              const vals = draftLines[line.id] ?? { qty: "0", rate: "0" };
              const linePreview = Math.max((Number(vals.qty) || 0) * (Number(vals.rate) || 0), 0);
              return (
                <div key={line.id} className="space-y-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between text-sm font-medium">
                    <span>{line.description}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {formatPaise(Math.round(linePreview * 100))}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="grid gap-1">
                      <Label htmlFor={`qty-${line.id}`} className="text-xs">
                        Qty ({line.unit})
                      </Label>
                      <Input
                        id={`qty-${line.id}`}
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={vals.qty}
                        onChange={(e) =>
                          setDraftLines((prev) => ({
                            ...prev,
                            [line.id]: { ...vals, qty: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="grid gap-1">
                      <Label htmlFor={`rate-${line.id}`} className="text-xs">
                        Rate (₹ / {line.unit})
                      </Label>
                      <Input
                        id={`rate-${line.id}`}
                        type="number"
                        min="0"
                        step="0.01"
                        value={vals.rate}
                        onChange={(e) =>
                          setDraftLines((prev) => ({
                            ...prev,
                            [line.id]: { ...vals, rate: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>
              );
            })}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={savingDraft}
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingDraft}>
                {savingDraft ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
