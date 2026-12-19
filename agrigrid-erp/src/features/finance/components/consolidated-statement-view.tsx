"use client";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { GstBreakdown } from "@/features/finance/components/gst-breakdown";
import { formatPaise, invoiceOutstandingPaise, type Invoice } from "@/lib/domain/finance";

export function ConsolidatedStatementView({
  open,
  onOpenChange,
  invoice,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: Invoice | null;
}) {
  if (!invoice) return null;
  const outstanding = invoiceOutstandingPaise(invoice);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {invoice.invoiceNo}
            {invoice.isConsolidated ? (
              <Badge variant="outline" className="border-info/30 bg-info/10 text-info">
                Consolidated Statement
              </Badge>
            ) : null}
          </DialogTitle>
          <DialogDescription>
            {invoice.customerName} ({invoice.villageName}) · {invoice.season} · Due{" "}
            {invoice.dueDate}
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead>WO</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Rate</TableHead>
                <TableHead className="text-right">Discount</TableHead>
                <TableHead className="text-right">GST %</TableHead>
                <TableHead className="text-right">Line Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.lines.map((line) => (
                <TableRow key={line.id}>
                  <TableCell className="text-xs font-medium">{line.description}</TableCell>
                  <TableCell className="font-mono text-[11px] text-muted-foreground">
                    {line.workOrderRef ?? "—"}
                  </TableCell>
                  <TableCell className="tabular-nums text-right text-xs">
                    {line.quantityHundredths / 100} {line.unit}
                  </TableCell>
                  <TableCell className="tabular-nums text-right text-xs">
                    {formatPaise(line.unitPricePaise)}
                  </TableCell>
                  <TableCell className="tabular-nums text-right text-xs text-success">
                    {line.discountPaise > 0 ? `−${formatPaise(line.discountPaise)}` : "—"}
                  </TableCell>
                  <TableCell className="tabular-nums text-right text-xs">
                    {line.taxRateBps / 100}%
                  </TableCell>
                  <TableCell className="tabular-nums text-right text-xs font-semibold">
                    {formatPaise(line.lineTotalPaise)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <GstBreakdown invoice={invoice} />

        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">
            Paid: <strong className="text-success">{formatPaise(invoice.paidPaise)}</strong>
          </span>
          <span className="text-muted-foreground">
            Balance due:{" "}
            <strong className={outstanding > 0 ? "text-destructive" : "text-success"}>
              {formatPaise(outstanding)}
            </strong>
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
