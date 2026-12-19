"use client";

import * as React from "react";
import { Plus } from "lucide-react";

import { MetricCard } from "@/components/erp/metric-card";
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

export default function ExpensesPage() {
  const { state, addExpense } = useFinance();
  const [open, setOpen] = React.useState(false);
  const [category, setCategory] = React.useState<"fuel" | "repair" | "spares" | "transport" | "other">("fuel");
  const [machineName, setMachineName] = React.useState("Tractor T-01");
  const [liters, setLiters] = React.useState("25");
  const [amountInr, setAmountInr] = React.useState("2375");
  const [notes, setNotes] = React.useState("");

  const fuelTotal = state.expenses
    .filter((e) => e.category === "fuel")
    .reduce((sum, e) => sum + e.amountPaise, 0);
  const totalLiters = state.expenses
    .filter((e) => e.category === "fuel")
    .reduce((sum, e) => sum + (e.liters ?? 0), 0);
  const nonFuelTotal = state.expenses
    .filter((e) => e.category !== "fuel")
    .reduce((sum, e) => sum + e.amountPaise, 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = addExpense({
      category,
      machineName,
      amountInr: Number(amountInr) || 0,
      liters: category === "fuel" ? Number(liters) || 0 : undefined,
      notes,
    });
    if (ok) {
      setOpen(false);
      setNotes("");
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Expenses & fuel"
        description="Operational expenses plus diesel rollup from field fuel transactions by machine and work order."
        crumbs={[{ label: "Finance" }, { label: "Expenses & fuel" }]}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="mr-1.5 size-4" />
            Log expense
          </Button>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <MetricCard label="Fuel spend" value={formatPaise(fuelTotal)} hint={`${totalLiters} L logged`} />
          <MetricCard label="Non-fuel opex" value={formatPaise(nonFuelTotal)} hint="Repairs, spares, transport" />
          <MetricCard label="Total expenses" value={formatPaise(fuelTotal + nonFuelTotal)} hint="Feeds machine P&L (Phase 06)" />
        </div>

        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Machine</TableHead>
                <TableHead>WO / Ref</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Liters</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.expenses.map((exp) => (
                <TableRow key={exp.id}>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">{exp.category}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{exp.machineName ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{exp.workOrderRef ?? "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{exp.notes}</TableCell>
                  <TableCell className="tabular-nums text-right text-xs">{exp.liters ? `${exp.liters} L` : "—"}</TableCell>
                  <TableCell className="tabular-nums text-right font-semibold">{formatPaise(exp.amountPaise)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log Expense / Fuel Entry</DialogTitle>
            <DialogDescription>Feeds `v_machine_cost_components` for Phase 06 profitability.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="exp-cat">Category</Label>
                <Select value={category} onValueChange={(v) => v && setCategory(v as typeof category)}>
                  <SelectTrigger id="exp-cat"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fuel">Fuel</SelectItem>
                    <SelectItem value="repair">Repair</SelectItem>
                    <SelectItem value="spares">Spares</SelectItem>
                    <SelectItem value="transport">Transport</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="exp-machine">Machine</Label>
                <Input id="exp-machine" value={machineName} onChange={(e) => setMachineName(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="exp-amt">Amount (INR)</Label>
                <Input id="exp-amt" type="number" min={1} value={amountInr} onChange={(e) => setAmountInr(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="exp-lit">Liters (fuel only)</Label>
                <Input id="exp-lit" type="number" min={0} disabled={category !== "fuel"} value={liters} onChange={(e) => setLiters(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="exp-notes">Notes</Label>
              <Input id="exp-notes" placeholder="Receipt details" value={notes} onChange={(e) => setNotes(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Save expense</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
