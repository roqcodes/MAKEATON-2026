"use client";

import * as React from "react";
import { Siren } from "lucide-react";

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
import type { Machine } from "@/lib/domain/fleet";
import { breakdownSeverities, type BreakdownSeverity } from "@/lib/domain/status";
import { reportBreakdownSchema, type ReportBreakdownInput } from "@/lib/validation/fleet";

type BreakdownFormProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  machines: Machine[];
  onSubmit: (input: ReportBreakdownInput) => boolean;
};

export function BreakdownForm({
  open,
  onOpenChange,
  machines,
  onSubmit,
}: BreakdownFormProps) {
  const [machineId, setMachineId] = React.useState(machines[0]?.id ?? "");
  const [workOrderRef, setWorkOrderRef] = React.useState("");
  const [severity, setSeverity] = React.useState<BreakdownSeverity>("high");
  const [description, setDescription] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = reportBreakdownSchema.safeParse({
      machineId,
      workOrderRef,
      severity,
      description,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form fields.");
      return;
    }
    const ok = onSubmit(parsed.data);
    if (ok) {
      setWorkOrderRef("");
      setDescription("");
      setError(null);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Siren className="size-4 text-destructive" />
            Report Breakdown Incident
          </DialogTitle>
          <DialogDescription>
            Reporting a breakdown immediately sets the machine status to <strong>DOWN</strong>{" "}
            (unavailable for new bookings) and alerts the mechanic role.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 py-2">
          {error ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          ) : null}

          <div className="grid gap-1.5">
            <Label htmlFor="bd-machine">Machine</Label>
            <Select value={machineId} onValueChange={(v) => v && setMachineId(v)}>
              <SelectTrigger id="bd-machine">
                <SelectValue placeholder="Select machine" />
              </SelectTrigger>
              <SelectContent>
                {machines.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name} ({m.registrationNo})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="bd-severity">Severity</Label>
              <Select
                value={severity}
                onValueChange={(v) => v && setSeverity(v as BreakdownSeverity)}
              >
                <SelectTrigger id="bd-severity">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {breakdownSeverities.map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="bd-wo">Work order (optional)</Label>
              <Input
                id="bd-wo"
                placeholder="e.g. WO-1042"
                value={workOrderRef}
                onChange={(e) => setWorkOrderRef(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="bd-desc">Incident description</Label>
            <Textarea
              id="bd-desc"
              rows={3}
              placeholder="Location, symptom, and whether field tow/replacement is required."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive">
              Log breakdown & alert mechanic
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
