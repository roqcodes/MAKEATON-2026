"use client";

import * as React from "react";
import { Plus } from "lucide-react";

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
import { useFinance } from "@/features/finance/finance-store";
import { formatPaise } from "@/lib/domain/finance";

export default function PricingAdminPage() {
  const { state, upsertRateCard } = useFinance();
  const [open, setOpen] = React.useState(false);
  const [sku, setSku] = React.useState("");
  const [label, setLabel] = React.useState("");
  const [unit, setUnit] = React.useState<"hour" | "acre" | "day" | "fixed">("acre");
  const [rateInr, setRateInr] = React.useState("1000");
  const [taxRatePct, setTaxRatePct] = React.useState("0");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = upsertRateCard({
      sku,
      label,
      unit,
      rateInr: Number(rateInr) || 0,
      taxRatePct: Number(taxRatePct) || 0,
    });
    if (ok) {
      setOpen(false);
      setSku("");
      setLabel("");
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Pricing & rate cards"
        description="Hourly, per-acre, and daily service rate cards. Org tax profile defaults to 0% GST (zero-rated farm hire for Dharti)."
        crumbs={[
          { label: "Administration" },
          { label: "Pricing" },
        ]}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="mr-1.5 size-4" />
            Add / update rate card
          </Button>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead className="text-right">Rate (INR)</TableHead>
                <TableHead className="text-right">GST snapshot</TableHead>
                <TableHead>Effective from</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.rateCards.map((rc) => (
                <TableRow key={rc.id}>
                  <TableCell className="font-mono text-xs font-medium">{rc.sku}</TableCell>
                  <TableCell className="font-medium">{rc.label}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      per {rc.unit}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums text-right font-semibold">
                    {formatPaise(rc.ratePaise)}
                  </TableCell>
                  <TableCell className="tabular-nums text-right">
                    <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
                      {rc.taxRateBps / 100}%
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums text-xs text-muted-foreground">
                    {rc.effectiveFrom}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save Rate Card</DialogTitle>
            <DialogDescription>All amounts are stored in exact integer paise / numeric(14,2).</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="rc-sku">SKU</Label>
                <Input id="rc-sku" placeholder="ROTAVATOR_PRO" value={sku} onChange={(e) => setSku(e.target.value)} required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rc-unit">Unit</Label>
                <Select value={unit} onValueChange={(v) => v && setUnit(v as typeof unit)}>
                  <SelectTrigger id="rc-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hour">hour</SelectItem>
                    <SelectItem value="acre">acre</SelectItem>
                    <SelectItem value="day">day</SelectItem>
                    <SelectItem value="fixed">fixed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="rc-label">Label</Label>
              <Input id="rc-label" placeholder="Service description" value={label} onChange={(e) => setLabel(e.target.value)} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="rc-rate">Rate (INR)</Label>
                <Input id="rc-rate" type="number" min={0} value={rateInr} onChange={(e) => setRateInr(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rc-tax">GST %</Label>
                <Input id="rc-tax" type="number" min={0} max={28} value={taxRatePct} onChange={(e) => setTaxRatePct(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Save rate card</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
