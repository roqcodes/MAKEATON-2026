"use client";

import * as React from "react";
import { CloudRain } from "lucide-react";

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
import { Textarea } from "@/components/ui/textarea";
import type { RainRescheduleInput } from "@/lib/validation/orchestration";

type RainRescheduleDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedBookingIds: string[];
  onSubmit: (input: RainRescheduleInput) => boolean;
};

export function RainRescheduleDialog({
  open,
  onOpenChange,
  selectedBookingIds,
  onSubmit,
}: RainRescheduleDialogProps) {
  const [shiftDays, setShiftDays] = React.useState("2");
  const [weatherNote, setWeatherNote] = React.useState("50 mm Kharif rain forecast — field wet");
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!weatherNote.trim() || weatherNote.trim().length < 4) {
      setError("Please enter a short weather note.");
      return;
    }
    const ok = onSubmit({
      bookingIds: selectedBookingIds,
      shiftDays: Math.max(1, Number(shiftDays) || 1),
      weatherNote: weatherNote.trim(),
    });
    if (ok) {
      setError(null);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CloudRain className="size-4 text-info" />
            Rain Reschedule ({selectedBookingIds.length} booking
            {selectedBookingIds.length === 1 ? "" : "s"})
          </DialogTitle>
          <DialogDescription>
            Atomically shifts selected bookings and their reservations forward, preserving booking
            IDs and logging `rain_delay` events.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-4 py-2">
          {error ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          ) : null}

          <div className="grid gap-1.5">
            <Label htmlFor="rain-days">Shift forward by (days)</Label>
            <Input
              id="rain-days"
              type="number"
              min={1}
              max={30}
              value={shiftDays}
              onChange={(e) => setShiftDays(e.target.value)}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="rain-note">Weather / disruption note</Label>
            <Textarea
              id="rain-note"
              rows={2}
              value={weatherNote}
              onChange={(e) => setWeatherNote(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Shift bookings</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
