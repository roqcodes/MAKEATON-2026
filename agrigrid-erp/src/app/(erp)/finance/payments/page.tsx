"use client";

import * as React from "react";
import { CalendarClock, HandCoins } from "lucide-react";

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
import { useFinance } from "@/features/finance/finance-store";
import { formatPaise, invoiceOutstandingPaise, type PaymentMethod } from "@/lib/domain/finance";

export default function PaymentsPage() {
  const { state, recordPayment, recordDeferredPromise } = useFinance();
  const [payOpen, setPayOpen] = React.useState(false);
  const [defOpen, setDefOpen] = React.useState(false);

  const payableInvoices = state.invoices.filter((i) =>
    ["issued", "partially_paid"].includes(i.status),
  );
  const [invoiceId, setInvoiceId] = React.useState(payableInvoices[0]?.id ?? "");
  const [amountInr, setAmountInr] = React.useState("2500");
  const [method, setMethod] = React.useState<PaymentMethod>("upi");
  const [referenceNo, setReferenceNo] = React.useState("");

  const [defInvoiceId, setDefInvoiceId] = React.useState(payableInvoices[0]?.id ?? "");
  const [defAmount, setDefAmount] = React.useState("5000");
  const [defDate, setDefDate] = React.useState("2027-03-20");
  const [cropNote, setCropNote] = React.useState("Post-Rabi wheat harvest sale");

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    const inv = state.invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    const ok = recordPayment({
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

  const handleDeferred = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = recordDeferredPromise({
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
            <Button variant="outline" onClick={() => setDefOpen(true)}>
              <CalendarClock className="mr-1.5 size-4" />
              Deferred promise
            </Button>
            <Button onClick={() => setPayOpen(true)}>
              <HandCoins className="mr-1.5 size-4" />
              Record payment
            </Button>
          </>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <Tabs defaultValue="payments" className="space-y-4">
          <TabsList>
            <TabsTrigger value="payments">Payments ({state.payments.length})</TabsTrigger>
            <TabsTrigger value="deferred">
              Deferred harvest promises ({state.deferredPromises.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="payments">
            <div className="overflow-x-auto rounded-lg border bg-card">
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
                  {state.payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.customerName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="uppercase">{p.method}</Badge>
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
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="deferred">
            <div className="overflow-x-auto rounded-lg border bg-card">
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
                  {state.deferredPromises.map((d) => (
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
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Record Payment Dialog */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record & Allocate Payment</DialogTitle>
            <DialogDescription>Sum of allocations is strictly bounded by payment amount in integer paise.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePay} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="pay-inv">Invoice</Label>
              <Select value={invoiceId} onValueChange={(v) => v && setInvoiceId(v)}>
                <SelectTrigger id="pay-inv">
                  <SelectValue />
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
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="pay-amt">Amount (INR)</Label>
                <Input id="pay-amt" type="number" min={1} value={amountInr} onChange={(e) => setAmountInr(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="pay-method">Method</Label>
                <Select value={method} onValueChange={(v) => v && setMethod(v as PaymentMethod)}>
                  <SelectTrigger id="pay-method">
                    <SelectValue />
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
            <DialogDescription>Tracks promise date and aging without marking the invoice paid.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDeferred} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="def-inv">Invoice</Label>
              <Select value={defInvoiceId} onValueChange={(v) => v && setDefInvoiceId(v)}>
                <SelectTrigger id="def-inv">
                  <SelectValue />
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
            <div className="grid grid-cols-2 gap-3">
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
