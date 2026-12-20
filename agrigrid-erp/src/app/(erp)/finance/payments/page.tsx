"use client";

import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { Banknote, CalendarClock, CheckCircle2, HandCoins, Wallet } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TableControlsBar,
  TablePagination,
  useTableControls,
  type FilterOption,
  type SortOption,
} from "@/components/erp/table-controls";
import { useFinance } from "@/features/finance/finance-store";
import {
  formatPaise,
  invoiceOutstandingPaise,
  type DeferredPaymentPromise,
  type PaymentMethod,
  type PaymentRecord,
} from "@/lib/domain/finance";

const METHOD_LABELS: Record<PaymentMethod, string> = {
  upi: "UPI",
  cash: "Cash",
  bank_transfer: "Bank Transfer",
  adjustment: "Adjustment",
};

const PAY_METHOD_FILTERS: FilterOption[] = [
  { value: "upi", label: "UPI" },
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "adjustment", label: "Adjustment" },
];

const PAY_SORT_OPTIONS: SortOption<PaymentRecord>[] = [
  { value: "date", label: "Date", compare: (a, b) => a.receivedAt.localeCompare(b.receivedAt) },
  { value: "customer", label: "Customer", compare: (a, b) => a.customerName.localeCompare(b.customerName) },
  { value: "amount", label: "Amount", compare: (a, b) => a.amountPaise - b.amountPaise },
];

const DEF_STATUS_FILTERS: FilterOption[] = [
  { value: "open", label: "Open" },
  { value: "kept", label: "Kept" },
  { value: "overdue", label: "Overdue" },
];

const DEF_SORT_OPTIONS: SortOption<DeferredPaymentPromise>[] = [
  { value: "date", label: "Promise date", compare: (a, b) => a.promiseDate.localeCompare(b.promiseDate) },
  { value: "customer", label: "Customer", compare: (a, b) => a.customerName.localeCompare(b.customerName) },
  { value: "amount", label: "Amount", compare: (a, b) => a.promisedAmountPaise - b.promisedAmountPaise },
];

export default function PaymentsPage() {
  const { state, recordPayment, recordDeferredPromise } = useFinance();
  const payTable = useTableControls({
    items: state.payments,
    searchText: (p) => `${p.customerName} ${p.referenceNo} ${p.method}`,
    filterValue: (p) => p.method,
    sortOptions: PAY_SORT_OPTIONS,
    defaultSort: "date",
  });
  const defTable = useTableControls({
    items: state.deferredPromises,
    searchText: (d) => `${d.invoiceNo} ${d.customerName} ${d.cropNote} ${d.status}`,
    filterValue: (d) => d.status,
    sortOptions: DEF_SORT_OPTIONS,
    defaultSort: "date",
  });
  const [payOpen, setPayOpen] = React.useState(false);
  const [defOpen, setDefOpen] = React.useState(false);

  const payableInvoices = React.useMemo(
    () => state.invoices.filter((i) => ["issued", "partially_paid"].includes(i.status)),
    [state.invoices],
  );
  const [invoiceId, setInvoiceId] = React.useState(payableInvoices[0]?.id ?? "");
  const [amountInr, setAmountInr] = React.useState("0");
  const [method, setMethod] = React.useState<PaymentMethod>("upi");
  const [referenceNo, setReferenceNo] = React.useState("");

  const [defInvoiceId, setDefInvoiceId] = React.useState(payableInvoices[0]?.id ?? "");
  const [defAmount, setDefAmount] = React.useState("0");
  const [defDate, setDefDate] = React.useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 2);
    return d.toISOString().slice(0, 10);
  });
  const [cropNote, setCropNote] = React.useState("Post-harvest sale settlement");

  React.useEffect(() => {
    if (!invoiceId && payableInvoices[0]) {
      setInvoiceId(payableInvoices[0].id);
      setAmountInr(String(Math.round(invoiceOutstandingPaise(payableInvoices[0]) / 100)));
    }
    if (!defInvoiceId && payableInvoices[0]) {
      setDefInvoiceId(payableInvoices[0].id);
      setDefAmount(String(Math.round(invoiceOutstandingPaise(payableInvoices[0]) / 100)));
    }
  }, [invoiceId, defInvoiceId, payableInvoices]);

  const totalCollected = state.payments.reduce((sum, p) => sum + p.amountPaise, 0);
  const totalAllocated = state.payments.reduce((sum, p) => sum + p.allocatedPaise, 0);
  const totalUnallocated = Math.max(0, totalCollected - totalAllocated);
  const totalDeferred = state.deferredPromises
    .filter((d) => d.status !== "kept")
    .reduce((sum, d) => sum + d.promisedAmountPaise, 0);

  const selectedPayInv = payableInvoices.find((i) => i.id === invoiceId);
  const selectedDefInv = payableInvoices.find((i) => i.id === defInvoiceId);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = state.invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    const ok = await recordPayment({
      customerId: inv.customerId,
      customerName: inv.customerName,
      invoiceId: inv.id,
      amountInr: Number(amountInr) || 0,
      method,
      referenceNo,
    });
    if (ok) {
      setPayOpen(false);
      setReferenceNo("");
    }
  };

  const handleDeferred = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await recordDeferredPromise({
      invoiceId: defInvoiceId,
      promisedAmountInr: Number(defAmount) || 0,
      promiseDate: defDate,
      cropNote,
    });
    if (ok) setDefOpen(false);
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Payments & receivables"
        description="Record cash/UPI payments, allocate partially against invoices, and track deferred post-harvest promises."
        crumbs={[{ label: "Finance" }, { label: "Payments & receivables" }]}
        actions={
          <>
            <Button variant="outline" onClick={() => setDefOpen(true)} disabled={payableInvoices.length === 0}>
              <CalendarClock className="mr-1.5 size-4" />
              Deferred promise
            </Button>
            <Button onClick={() => setPayOpen(true)} disabled={payableInvoices.length === 0}>
              <HandCoins className="mr-1.5 size-4" />
              Record payment
            </Button>
          </>
        }
      />

      <div className="erp-page-body">
        <StatStrip>
          <Stat compact icon={Banknote} tone="success" label="Collected" value={formatPaise(totalCollected)} />
          <Stat compact icon={CheckCircle2} label="Allocated" value={formatPaise(totalAllocated)} />
          <Stat compact icon={Wallet} tone="info" label="Unallocated" value={formatPaise(totalUnallocated)} />
          <Stat compact icon={CalendarClock} tone="warning" label="Deferred promises" value={formatPaise(totalDeferred)} />
        </StatStrip>

        <Tabs defaultValue="payments" className="space-y-4">
          <TabsList>
            <TabsTrigger value="payments">Payments ({state.payments.length})</TabsTrigger>
            <TabsTrigger value="deferred">
              Deferred harvest promises ({state.deferredPromises.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="payments" className="space-y-3">
            <TableControlsBar
              controls={payTable}
              placeholder="Search customer, reference, method…"
              filterLabel="Method"
              filterOptions={PAY_METHOD_FILTERS}
              sortOptions={PAY_SORT_OPTIONS}
            />
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Allocated</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payTable.pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                        {payTable.hasActiveFilters
                          ? "No payments match your search or filter."
                          : <>No payments recorded yet. Issue an invoice first, then click <span className="font-medium text-foreground">Record payment</span>.</>}
                      </TableCell>
                    </TableRow>
                  ) : (
                    payTable.pageItems.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">{p.customerName}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="uppercase">{p.method.replace("_", " ")}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{p.referenceNo}</TableCell>
                        <TableCell className="tabular-nums text-right font-semibold">
                          {formatPaise(p.amountPaise)}
                        </TableCell>
                        <TableCell className="tabular-nums text-right text-success">
                          {formatPaise(p.allocatedPaise)}
                        </TableCell>
                        <TableCell className="tabular-nums text-xs text-muted-foreground">
                          {new Date(p.receivedAt).toLocaleDateString("en-IN")}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ErpTable>
            <TablePagination controls={payTable} />
          </TabsContent>

          <TabsContent value="deferred" className="space-y-3">
            <TableControlsBar
              controls={defTable}
              placeholder="Search invoice, customer, crop note…"
              filterLabel="Status"
              filterOptions={DEF_STATUS_FILTERS}
              sortOptions={DEF_SORT_OPTIONS}
            />
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Crop / Harvest note</TableHead>
                    <TableHead>Promise date</TableHead>
                    <TableHead className="text-right">Promised amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {defTable.pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                        {defTable.hasActiveFilters
                          ? "No deferred promises match your search or filter."
                          : "No deferred harvest promises logged yet."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    defTable.pageItems.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-mono text-xs font-semibold">{d.invoiceNo}</TableCell>
                        <TableCell className="font-medium">{d.customerName}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{d.cropNote}</TableCell>
                        <TableCell className="tabular-nums text-xs">{d.promiseDate}</TableCell>
                        <TableCell className="tabular-nums text-right font-semibold">
                          {formatPaise(d.promisedAmountPaise)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize border-warning/40 bg-warning/15 text-warning-foreground">
                            {d.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ErpTable>
            <TablePagination controls={defTable} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Record Payment Dialog */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record & Allocate Payment</DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePay} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="pay-inv">Invoice</Label>
              <Select
                value={invoiceId}
                onValueChange={(v) => {
                  if (!v) return;
                  setInvoiceId(v);
                  const found = payableInvoices.find((i) => i.id === v);
                  if (found) setAmountInr(String(Math.round(invoiceOutstandingPaise(found) / 100)));
                }}
              >
                <SelectTrigger id="pay-inv" className="w-full min-w-0">
                  <SelectValue placeholder="Choose invoice">
                    {selectedPayInv
                      ? `${selectedPayInv.invoiceNo} — ${selectedPayInv.customerName} (Due ${formatPaise(invoiceOutstandingPaise(selectedPayInv))})`
                      : "Choose invoice"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {payableInvoices.map((inv) => (
                    <SelectItem key={inv.id} value={inv.id}>
                      {inv.invoiceNo} — {inv.customerName} (Due {formatPaise(invoiceOutstandingPaise(inv))})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="pay-amt">Amount (INR)</Label>
                <Input id="pay-amt" type="number" min={1} value={amountInr} onChange={(e) => setAmountInr(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="pay-method">Method</Label>
                <Select value={method} onValueChange={(v) => v && setMethod(v as PaymentMethod)}>
                  <SelectTrigger id="pay-method" className="w-full min-w-0">
                    <SelectValue>{METHOD_LABELS[method]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="upi">UPI</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pay-ref">Reference no</Label>
              <Input id="pay-ref" placeholder="UPI txn id or receipt #" value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPayOpen(false)}>Cancel</Button>
              <Button type="submit">Record & allocate</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Deferred Harvest Promise Dialog */}
      <Dialog open={defOpen} onOpenChange={setDefOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log Deferred Harvest Promise</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleDeferred} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="def-inv">Invoice</Label>
              <Select
                value={defInvoiceId}
                onValueChange={(v) => {
                  if (!v) return;
                  setDefInvoiceId(v);
                  const found = payableInvoices.find((i) => i.id === v);
                  if (found) setDefAmount(String(Math.round(invoiceOutstandingPaise(found) / 100)));
                }}
              >
                <SelectTrigger id="def-inv" className="w-full min-w-0">
                  <SelectValue placeholder="Choose invoice">
                    {selectedDefInv
                      ? `${selectedDefInv.invoiceNo} — ${selectedDefInv.customerName}`
                      : "Choose invoice"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {payableInvoices.map((inv) => (
                    <SelectItem key={inv.id} value={inv.id}>
                      {inv.invoiceNo} — {inv.customerName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="def-amt">Promised INR</Label>
                <Input id="def-amt" type="number" min={1} value={defAmount} onChange={(e) => setDefAmount(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="def-date">Promise date</Label>
                <Input id="def-date" type="date" value={defDate} onChange={(e) => setDefDate(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="def-note">Crop linkage note</Label>
              <Input id="def-note" value={cropNote} onChange={(e) => setCropNote(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDefOpen(false)}>Cancel</Button>
              <Button type="submit">Save promise</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
