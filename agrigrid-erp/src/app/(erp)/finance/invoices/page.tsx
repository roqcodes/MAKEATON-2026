"use client";

import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { Banknote, Eye, FileCheck2, FileText, IndianRupee, Pencil, Plus, TrendingUp } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConsolidatedStatementView } from "@/features/finance/components/consolidated-statement-view";
import {
  TableControlsBar,
  TablePagination,
  useTableControls,
  type FilterOption,
  type SortOption,
} from "@/components/erp/table-controls";
import { useFinance } from "@/features/finance/finance-store";
import { useWorkspace } from "@/features/workspace/workspace-context";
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

const UNIT_LABELS = {
  acre: "Per acre",
  hour: "Per hour",
  day: "Per day",
  fixed: "Fixed",
} as const;

const INVOICE_FILTER_OPTIONS: FilterOption[] = [
  { value: "draft", label: "Draft" },
  { value: "issued", label: "Issued" },
  { value: "partially_paid", label: "Partially paid" },
  { value: "paid", label: "Paid" },
  { value: "void", label: "Void" },
  { value: "written_off", label: "Written off" },
];

const INVOICE_SORT_OPTIONS: SortOption<Invoice>[] = [
  { value: "date", label: "Issue date", compare: (a, b) => a.issueDate.localeCompare(b.issueDate) },
  { value: "invoiceNo", label: "Invoice #", compare: (a, b) => a.invoiceNo.localeCompare(b.invoiceNo) },
  { value: "customer", label: "Customer", compare: (a, b) => a.customerName.localeCompare(b.customerName) },
  { value: "total", label: "Total amount", compare: (a, b) => a.totalPaise - b.totalPaise },
  { value: "balance", label: "Balance due", compare: (a, b) => invoiceOutstandingPaise(a) - invoiceOutstandingPaise(b) },
];

export default function InvoicesPage() {
  const { state, issueInvoice, createInvoice, updateInvoiceLine } = useFinance();
  const invTable = useTableControls({
    items: state.invoices,
    searchText: (i) => `${i.invoiceNo} ${i.customerName} ${i.villageName} ${i.season} ${i.status}`,
    filterValue: (i) => i.status,
    sortOptions: INVOICE_SORT_OPTIONS,
    defaultSort: "date",
  });
  const customers = useWorkspace().fleet.customers;
  const [selected, setSelected] = React.useState<Invoice | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);

  const [customerId, setCustomerId] = React.useState(customers[0]?.id ?? "");
  const [description, setDescription] = React.useState("");
  const [quantity, setQuantity] = React.useState("1");
  const [unit, setUnit] = React.useState<"acre" | "hour" | "day" | "fixed">("acre");
  const [unitPriceInr, setUnitPriceInr] = React.useState("1000");
  const [season, setSeason] = React.useState("");
  const [issueImmediately, setIssueImmediately] = React.useState(false);

  const [editing, setEditing] = React.useState<Invoice | null>(null);
  const [draftLines, setDraftLines] = React.useState<Record<string, { qty: string; rate: string }>>({});
  const [savingDraft, setSavingDraft] = React.useState(false);

  React.useEffect(() => {
    if (!customerId && customers[0]) {
      setCustomerId(customers[0].id);
    }
  }, [customerId, customers]);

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
  const totalExpenses = state.expenses.reduce((sum, e) => sum + e.amountPaise, 0);
  const netCashflow = totalCollected - totalExpenses;

  const estimatedTotal = Math.max(0, (Number(quantity) || 0) * (Number(unitPriceInr) || 0));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId || !description.trim()) return;
    const ok = await createInvoice({
      customerId,
      description: description.trim(),
      quantity: Number(quantity) || 1,
      unit,
      unitPriceInr: Number(unitPriceInr) || 0,
      season: season.trim() || undefined,
      issueImmediately,
    });
    if (ok) {
      setCreateOpen(false);
      setDescription("");
      setQuantity("1");
      setUnitPriceInr("1000");
      setSeason("");
      setIssueImmediately(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Invoices"
        description="Farmer invoices, tool rental bills, and consolidated statements."
        crumbs={[
          { label: "Finance" },
          { label: "Invoices" },
        ]}
        actions={
          <Button onClick={() => setCreateOpen(true)} disabled={customers.length === 0}>
            <Plus className="mr-1.5 size-4" />
            New invoice
          </Button>
        }
      />

      <div className="erp-page-body">
        <StatStrip>
          <Stat compact icon={FileText} label="Total billed" value={formatPaise(totalBilled)} />
          <Stat compact icon={Banknote} tone="success" label="Collected" value={formatPaise(totalCollected)} />
          <Stat compact icon={IndianRupee} tone="warning" label="Outstanding" value={formatPaise(totalOutstanding)} />
          <Stat
            compact
            icon={TrendingUp}
            tone={netCashflow >= 0 ? "success" : "danger"}
            label="Net cashflow"
            value={formatPaise(netCashflow)}
          />
        </StatStrip>

        <TableControlsBar
          controls={invTable}
          placeholder="Search invoice #, customer, village…"
          filterLabel="Status"
          filterOptions={INVOICE_FILTER_OPTIONS}
          sortOptions={INVOICE_SORT_OPTIONS}
        />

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
              {invTable.pageItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                    {invTable.hasActiveFilters
                      ? "No invoices match your search or filter."
                      : <>No invoices yet. Invoices are generated automatically when work orders or tool rentals finish, or click <span className="font-medium text-foreground">New invoice</span>.</>}
                  </TableCell>
                </TableRow>
              ) : (
                invTable.pageItems.map((inv) => {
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
                })
              )}
            </TableBody>
          </Table>
        </ErpTable>
        <TablePagination controls={invTable} />
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Invoice</DialogTitle>
            <DialogDescription>
              Create a draft or issued invoice for a farmer (0% GST farm hire profile).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="inv-cust">Customer</Label>
              <Select value={customerId} onValueChange={(v) => v && setCustomerId(v)}>
                <SelectTrigger id="inv-cust" className="w-full min-w-0">
                  <SelectValue placeholder="Select customer">
                    {customers.find((c) => c.id === customerId)?.displayName ?? "Select customer"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="inv-desc">Description</Label>
              <Input
                id="inv-desc"
                placeholder="e.g. Tractor ploughing · North field"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label htmlFor="inv-qty">Quantity</Label>
                <Input
                  id="inv-qty"
                  type="number"
                  min={0.1}
                  step="0.1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="inv-unit">Unit</Label>
                <Select value={unit} onValueChange={(v) => v && setUnit(v as typeof unit)}>
                  <SelectTrigger id="inv-unit" className="w-full min-w-0">
                    <SelectValue>{UNIT_LABELS[unit]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="acre">Per acre</SelectItem>
                    <SelectItem value="hour">Per hour</SelectItem>
                    <SelectItem value="day">Per day</SelectItem>
                    <SelectItem value="fixed">Fixed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="inv-rate">Rate (INR)</Label>
                <Input
                  id="inv-rate"
                  type="number"
                  min={1}
                  value={unitPriceInr}
                  onChange={(e) => setUnitPriceInr(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="inv-season">Season (optional)</Label>
              <Input
                id="inv-season"
                placeholder="e.g. Kharif 2026"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <Checkbox
                checked={issueImmediately}
                onCheckedChange={(checked) => setIssueImmediately(Boolean(checked))}
              />
              <span>Issue immediately so payments can be recorded right away</span>
            </label>
            <div className="flex justify-between rounded-xl border bg-muted/40 px-3 py-2 text-xs">
              <span className="text-muted-foreground">Estimated total</span>
              <span className="font-semibold tabular-nums">
                {formatPaise(Math.round(estimatedTotal * 100))}
              </span>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create invoice</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
