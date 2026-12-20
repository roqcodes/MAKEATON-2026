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

function defaultWindowForBooking(booking: BookingRecord | null): { start: string; end: string } {
  const baseDate = booking?.preferredDate?.slice(0, 10) || new Date().toISOString().slice(0, 10);
  const w = booking?.preferredTimeWindow?.toLowerCase() ?? "";
  if (w.includes("morning")) return { start: `${baseDate}T07:00`, end: `${baseDate}T10:00` };
  if (w.includes("afternoon")) return { start: `${baseDate}T13:00`, end: `${baseDate}T16:00` };
  if (w.includes("evening")) return { start: `${baseDate}T16:00`, end: `${baseDate}T19:00` };
  return { start: `${baseDate}T09:00`, end: `${baseDate}T12:00` };
}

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
  const [startsAt, setStartsAt] = React.useState(() => defaultWindowForBooking(null).start);
  const [endsAt, setEndsAt] = React.useState(() => defaultWindowForBooking(null).end);
  const [travelBuffer, setTravelBuffer] = React.useState("35");

  React.useEffect(() => {
    if (open && booking) {
      onClearConflict();
      const suggested = suggestTravelBuffer(booking.villageId, villages);
      setTravelBuffer(String(suggested.bufferMinutes));
      const requestedMachine =
        booking.assetId ? machines.find((m) => m.id === booking.assetId) : undefined;
      const selectableMachines = machines.filter(
        (m) => m.status !== "maintenance" && m.status !== "breakdown",
      );
      const pool = selectableMachines.length > 0 ? selectableMachines : machines;
      setMachineId(
        requestedMachine?.id ??
          (booking.serviceCode === "COMBINE"
            ? pool.find((m) => m.category === "combine")?.id ?? pool[0]?.id ?? ""
            : pool.find((m) => m.category === "tractor" && m.status === "available")?.id ??
              pool[0]?.id ??
              ""),
      );
      setImplementId(
        booking.serviceCode === "SEED_DRILL" ? implementsList[0]?.id ?? "none" : "none",
      );
      if (booking.scheduledStart && booking.scheduledEnd) {
        setStartsAt(booking.scheduledStart.slice(0, 16));
        setEndsAt(booking.scheduledEnd.slice(0, 16));
      } else {
        const win = defaultWindowForBooking(booking);
        setStartsAt(win.start);
        setEndsAt(win.end);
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
            {booking.gateNote ? ` · Gate note: ${booking.gateNote}` : ""}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 py-2">
          <ConflictAlert message={conflictMessage} onDismiss={onClearConflict} />

          <div className="grid gap-1.5">
            <Label htmlFor="rp-machine">Machine</Label>
            <Select value={machineId} onValueChange={(v) => v && setMachineId(v)}>
              <SelectTrigger id="rp-machine" className="w-full min-w-0">
                <SelectValue placeholder="Choose machine">
                  {(() => {
                    const m = machines.find((item) => item.id === machineId);
                    return m ? `${m.name} (${m.category.replace("_", " ")}) — ${m.status}` : "Choose machine";
                  })()}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {machines.map((m) => {
                  const unavailable = m.status === "maintenance" || m.status === "breakdown";
                  return (
                    <SelectItem key={m.id} value={m.id} disabled={unavailable}>
                      {m.name} ({m.category.replace("_", " ")}) — {m.status}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="rp-implement">Implement (optional)</Label>
              <Select value={implementId} onValueChange={(v) => v && setImplementId(v)}>
                <SelectTrigger id="rp-implement" className="w-full min-w-0">
                  <SelectValue>
                    {implementId === "none"
                      ? "None"
                      : (implementsList.find((item) => item.id === implementId)?.name ?? "None")}
                  </SelectValue>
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
                <SelectTrigger id="rp-operator" className="w-full min-w-0">
                  <SelectValue>
                    {operatorId === "none"
                      ? "Unassigned"
                      : (operators.find((item) => item.id === operatorId)?.displayName ?? "Unassigned")}
                  </SelectValue>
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
