"use client";

import * as React from "react";
import { CalendarPlus } from "lucide-react";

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
import { ConflictAlert } from "@/features/scheduling/components/conflict-alert";
import type { Implement, Machine } from "@/lib/domain/fleet";
import {
  suggestTravelBuffer,
  type BookingRecord,
  type OperatorRecord,
  type OrchestrationVillage,
} from "@/lib/domain/orchestration";
import type { AllocateScheduleInput } from "@/lib/validation/orchestration";

type ResourcePickerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: BookingRecord | null;
  machines: Machine[];
  implementsList: Implement[];
  operators: OperatorRecord[];
  villages: OrchestrationVillage[];
  conflictMessage: string | null;
  onClearConflict: () => void;
  onSubmit: (input: AllocateScheduleInput) => boolean | Promise<boolean>;
};

export function ResourcePicker({
  open,
  onOpenChange,
  booking,
  machines,
  implementsList,
  operators,
  villages,
  conflictMessage,
  onClearConflict,
  onSubmit,
}: ResourcePickerProps) {
  const [machineId, setMachineId] = React.useState(machines[0]?.id ?? "");
  const [implementId, setImplementId] = React.useState("none");
  const [operatorId, setOperatorId] = React.useState(operators[0]?.id ?? "none");
  const [startsAt, setStartsAt] = React.useState("2026-12-20T09:00");
  const [endsAt, setEndsAt] = React.useState("2026-12-20T12:00");
  const [travelBuffer, setTravelBuffer] = React.useState("35");

  React.useEffect(() => {
    if (open && booking) {
      onClearConflict();
      const suggested = suggestTravelBuffer(booking.villageId, villages);
      setTravelBuffer(String(suggested.bufferMinutes));
      setMachineId(
        booking.serviceCode === "COMBINE"
          ? machines.find((m) => m.category === "combine")?.id ?? machines[0]?.id ?? ""
          : machines.find((m) => m.category === "tractor" && m.status === "available")?.id ??
              machines[0]?.id ??
              "",
      );
      setImplementId(
        booking.serviceCode === "SEED_DRILL" ? implementsList[0]?.id ?? "none" : "none",
      );
      if (booking.scheduledStart && booking.scheduledEnd) {
        setStartsAt(booking.scheduledStart.slice(0, 16));
        setEndsAt(booking.scheduledEnd.slice(0, 16));
      }
    }
  }, [open, booking, machines, implementsList, villages, onClearConflict]);

  if (!booking) return null;

  const bufferSuggestion = suggestTravelBuffer(booking.villageId, villages);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSubmit({
      bookingId: booking.id,
      machineId,
      implementId: implementId === "none" ? undefined : implementId,
      operatorId: operatorId === "none" ? undefined : operatorId,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      travelBufferMinutes: Number(travelBuffer) || 0,
    });
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="size-4 text-primary" />
            Allocate Resources ({booking.bookingNo})
          </DialogTitle>
          <DialogDescription>
            {booking.customerName} · {booking.serviceName} · {booking.villageName} (
            {booking.areaAcres} ac)
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 py-2">
          <ConflictAlert message={conflictMessage} onDismiss={onClearConflict} />

          <div className="grid gap-1.5">
            <Label htmlFor="rp-machine">Machine</Label>
            <Select value={machineId} onValueChange={(v) => v && setMachineId(v)}>
              <SelectTrigger id="rp-machine">
                <SelectValue placeholder="Choose machine" />
              </SelectTrigger>
              <SelectContent>
                {machines.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name} ({m.category.replace("_", " ")}) — {m.status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="rp-implement">Implement (optional)</Label>
              <Select value={implementId} onValueChange={(v) => v && setImplementId(v)}>
                <SelectTrigger id="rp-implement">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {implementsList.map((imp) => (
                    <SelectItem key={imp.id} value={imp.id}>
                      {imp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="rp-operator">Operator</Label>
              <Select value={operatorId} onValueChange={(v) => v && setOperatorId(v)}>
                <SelectTrigger id="rp-operator">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {operators.map((op) => (
                    <SelectItem key={op.id} value={op.id}>
                      {op.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="rp-start">Starts at</Label>
              <Input
                id="rp-start"
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="rp-end">Ends at</Label>
              <Input
                id="rp-end"
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="rp-buffer">Travel buffer (minutes)</Label>
            <Input
              id="rp-buffer"
              type="number"
              min={0}
              max={240}
              value={travelBuffer}
              onChange={(e) => setTravelBuffer(e.target.value)}
            />
            <p className="text-[11px] text-muted-foreground">
              Suggested: {bufferSuggestion.explanation}
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Allocate slot</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
