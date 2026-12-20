"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";

import { ConditionPhotoField } from "@/components/erp/condition-photo-field";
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
import { Textarea } from "@/components/ui/textarea";
import { formatInr, type CustomerRef, type ToolItem } from "@/lib/domain/fleet";
import { conditionGrades, type ConditionGrade } from "@/lib/domain/status";
import { checkoutToolSchema, type CheckoutToolInput } from "@/lib/validation/fleet";

type ToolCheckoutWizardProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customers: CustomerRef[];
  tools: ToolItem[];
  onSubmit: (input: CheckoutToolInput) => boolean | Promise<boolean>;
};

export function ToolCheckoutWizard({
  open,
  onOpenChange,
  customers,
  tools,
  onSubmit,
}: ToolCheckoutWizardProps) {
  const [step, setStep] = React.useState<1 | 2>(1);
  const [customerId, setCustomerId] = React.useState(customers[0]?.id ?? "");
  const [toolId, setToolId] = React.useState(
    tools.find((t) => t.qtyAvailable > 0)?.id ?? tools[0]?.id ?? "",
  );
  const [dueBackAt, setDueBackAt] = React.useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
  });
  const [depositInr, setDepositInr] = React.useState<string>(() => {
    const first = tools.find((t) => t.qtyAvailable > 0) ?? tools[0];
    return String(first?.defaultDepositInr ?? 1000);
  });
  const [conditionGrade, setConditionGrade] = React.useState<ConditionGrade>("good");
  const [notes, setNotes] = React.useState("");
  const [photoDataUrl, setPhotoDataUrl] = React.useState<string | undefined>(undefined);
  const [error, setError] = React.useState<string | null>(null);

  const selectedTool = tools.find((t) => t.id === toolId);

  const handleToolChange = (val: string) => {
    setToolId(val);
    const t = tools.find((item) => item.id === val);
    if (t) setDepositInr(String(t.defaultDepositInr));
  };

  const reset = () => {
    setStep(1);
    setError(null);
    setNotes("");
    setPhotoDataUrl(undefined);
  };

  const handleFinish = async () => {
    const parsed = checkoutToolSchema.safeParse({
      customerId,
      toolId,
      dueBackAt,
      depositInr: Number(depositInr),
      conditionGrade,
      notes,
      photoDataUrl,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please verify all fields.");
      return;
    }
    const ok = await onSubmit(parsed.data);
    if (ok) {
      reset();
      onOpenChange(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tool Checkout Wizard</DialogTitle>
          <DialogDescription>Step {step} of 2</DialogDescription>
        </DialogHeader>

        {error ? (
          <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}

        {step === 1 ? (
          <div className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="checkout-customer">Customer</Label>
              <Select value={customerId} onValueChange={(v) => v && setCustomerId(v)}>
                <SelectTrigger id="checkout-customer">
                  <SelectValue placeholder="Choose customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.displayName} ({c.village})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="checkout-tool">Small tool</Label>
              <Select value={toolId} onValueChange={(v) => v && handleToolChange(v)}>
                <SelectTrigger id="checkout-tool">
                  <SelectValue placeholder="Choose tool" />
                </SelectTrigger>
                <SelectContent>
                  {tools.map((t) => (
                    <SelectItem key={t.id} value={t.id} disabled={t.qtyAvailable <= 0}>
                      {t.name} ({t.qtyAvailable}/{t.qtyTotal} available) —{" "}
                      {formatInr(t.dailyRateInr)}/day
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="checkout-due">Due back date</Label>
              <Input
                id="checkout-due"
                type="date"
                value={dueBackAt}
                onChange={(e) => setDueBackAt(e.target.value)}
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-4 py-2">
            <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
              Issuing <strong className="text-foreground">{selectedTool?.name}</strong> (SKU:{" "}
              {selectedTool?.sku}).
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="checkout-deposit">Held deposit amount (INR)</Label>
              <Input
                id="checkout-deposit"
                type="number"
                min={0}
                step={50}
                value={depositInr}
                onChange={(e) => setDepositInr(e.target.value)}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="checkout-condition">Condition out</Label>
              <Select
                value={conditionGrade}
                onValueChange={(v) => v && setConditionGrade(v as ConditionGrade)}
              >
                <SelectTrigger id="checkout-condition">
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

            <div className="grid gap-1.5">
              <Label htmlFor="checkout-notes">Inspection notes</Label>
              <Textarea
                id="checkout-notes"
                rows={2}
                placeholder="e.g. Battery 100%, nozzle and lance included."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <ConditionPhotoField
              label="Checkout photo (condition proof)"
              hint="Snap the tool before handover so you have proof if returned damaged."
              value={photoDataUrl}
              onChange={setPhotoDataUrl}
            />
          </div>
        )}

        <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          {step === 2 ? (
            <Button type="button" variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft className="mr-1.5 size-4" />
              Back
            </Button>
          ) : (
            <div />
          )}

          {step === 1 ? (
            <Button
              type="button"
              onClick={() => {
                if (!customerId || !toolId || !dueBackAt) {
                  setError("Select customer, tool, and due date.");
                  return;
                }
                setError(null);
                setStep(2);
              }}
            >
              Next
              <ArrowRight className="ml-1.5 size-4" />
            </Button>
          ) : (
            <Button type="button" onClick={handleFinish}>
              <CheckCircle2 className="mr-1.5 size-4" />
              Confirm checkout
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
