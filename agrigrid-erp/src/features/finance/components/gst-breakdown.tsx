import { formatPaise, type Invoice } from "@/lib/domain/finance";

export function GstBreakdown({ invoice }: { invoice: Invoice }) {
  return (
    <div className="space-y-1.5 rounded-md border bg-muted/40 p-3 text-xs">
      <div className="flex justify-between">
        <span className="text-muted-foreground">Subtotal (after line discounts)</span>
        <span className="tabular-nums font-medium">{formatPaise(invoice.subtotalPaise)}</span>
      </div>
      {invoice.discountPaise > 0 ? (
        <div className="flex justify-between text-success">
          <span>Group / line discounts</span>
          <span className="tabular-nums">−{formatPaise(invoice.discountPaise)}</span>
        </div>
      ) : null}
      <div className="flex justify-between">
        <span className="text-muted-foreground">
          GST ({invoice.taxProfileLabel.replaceAll("_", " ")} · 0%)
        </span>
        <span className="tabular-nums font-medium">{formatPaise(invoice.taxPaise)}</span>
      </div>
      <div className="flex justify-between border-t pt-1.5 text-sm font-semibold">
        <span>Invoice Total</span>
        <span className="tabular-nums">{formatPaise(invoice.totalPaise)}</span>
      </div>
    </div>
  );
}
