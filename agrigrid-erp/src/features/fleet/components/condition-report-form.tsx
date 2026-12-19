"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Textarea } from "@/components/ui/textarea";
import { calculateDamageDeduction, formatInr, type ToolRental } from "@/lib/domain/fleet";
import { conditionGrades, damageCodes, type ConditionGrade } from "@/lib/domain/status";
import type { ReturnToolInput } from "@/lib/validation/fleet";

type ConditionReportFormProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rental: ToolRental | null;
  toolName: string;
  onSubmit: (input: ReturnToolInput) => boolean;
};

export function ConditionReportForm({
  open,
  onOpenChange,
  rental,
  toolName,
  onSubmit,
}: ConditionReportFormProps) {
  const [conditionGrade, setConditionGrade] = React.useState<ConditionGrade>("good");
  const [selectedCodes, setSelectedCodes] = React.useState<string[]>([]);
  const [manualDeduction, setManualDeduction] = React.useState("0");
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    if (open && rental) {
      setConditionGrade(rental.status === "overdue" ? "fair" : "good");
      setSelectedCodes(rental.status === "overdue" ? ["LATE_RETURN"] : []);
      setManualDeduction("0");
      setNotes("");
    }
  }, [open, rental]);

  if (!rental) return null;

  const calc = calculateDamageDeduction(
    rental.depositInr,
    selectedCodes,
    Number(manualDeduction) || 0,
  );

  const toggleCode = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onSubmit({
      toolRentalId: rental.id,
      conditionGrade,
      damageCodes: selectedCodes,
      manualDeductionInr: Number(manualDeduction) || 0,
      notes,
    });
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Return & Condition Report ({rental.rentalNo})</DialogTitle>
          <DialogDescription>
            Inspect <strong>{toolName}</strong>. Held deposit: {formatInr(rental.depositInr)}.
            Deductions trigger the Phase 05 settlement workflow.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 py-2">
          <div className="grid gap-1.5">
            <Label htmlFor="return-grade">Condition in</Label>
            <Select
              value={conditionGrade}
              onValueChange={(v) => v && setConditionGrade(v as ConditionGrade)}
            >
              <SelectTrigger id="return-grade">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {conditionGrades.map((g) => (
                  <SelectItem key={g} value={g} className="capitalize">
                    {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>Damage / penalty codes</Label>
            <div className="grid grid-cols-1 gap-2 rounded-md border p-3 sm:grid-cols-2">
              {damageCodes.map((d) => (
                <label
                  key={d.code}
                  className="flex cursor-pointer items-center gap-2 text-xs leading-tight"
                >
                  <Checkbox
                    checked={selectedCodes.includes(d.code)}
                    onCheckedChange={() => toggleCode(d.code)}
                  />
                  <span>
                    {d.label}{" "}
                    <span className="text-muted-foreground">({formatInr(d.defaultFeeInr)})</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="manual-deduction">Additional deduction (INR)</Label>
            <Input
              id="manual-deduction"
              type="number"
              min={0}
              step={50}
              value={manualDeduction}
              onChange={(e) => setManualDeduction(e.target.value)}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="return-notes">Inspector notes</Label>
            <Textarea
              id="return-notes"
              rows={2}
              placeholder="Describe wear, missing parts, or repair estimate."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="rounded-md border bg-muted/40 p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total deduction:</span>
              <span className="tabular-nums font-semibold">{formatInr(calc.deductionInr)}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-muted-foreground">Estimated deposit refund (Phase 05):</span>
              <span className="tabular-nums font-semibold text-success">
                {formatInr(calc.depositRefundInr)}
              </span>
            </div>
            {calc.depositInsufficient ? (
              <Alert variant="destructive" className="mt-2 py-2">
                <AlertTriangle className="size-4" />
                <AlertTitle className="text-xs font-semibold">Deposit insufficient</AlertTitle>
                <AlertDescription className="text-xs">
                  Customer balance due: {formatInr(calc.customerBalanceDueInr)} (carried to customer
                  account in Phase 05).
                </AlertDescription>
              </Alert>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Complete return</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
