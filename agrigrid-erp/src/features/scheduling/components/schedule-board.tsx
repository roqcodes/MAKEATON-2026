"use client";


import { ErpTable } from "@/components/erp/erp-table";
import { ClipboardPlus, CloudRain, Route, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Implement, Machine } from "@/lib/domain/fleet";
import type {
  BookingRecord,
  OperatorRecord,
  ResourceReservation,
} from "@/lib/domain/orchestration";

type ScheduleBoardProps = {
  reservations: ResourceReservation[];
  bookings: BookingRecord[];
  machines: Machine[];
  implementsList: Implement[];
  operators: OperatorRecord[];
  selectedIds: string[];
  onToggleSelect: (bookingId: string) => void;
  onReallocate: (booking: BookingRecord) => void;
  onRelease: (bookingId: string) => void;
  onCreateWo: (bookingId: string) => void;
};

function fmtWindow(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  const dateFmt: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" };
  const timeFmt: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
  const sameDay = s.toDateString() === e.toDateString();
  if (sameDay) {
    return `${s.toLocaleDateString("en-IN", dateFmt)} · ${s.toLocaleTimeString("en-IN", timeFmt)}–${e.toLocaleTimeString("en-IN", timeFmt)}`;
  }
  return `${s.toLocaleDateString("en-IN", dateFmt)} ${s.toLocaleTimeString("en-IN", timeFmt)} → ${e.toLocaleDateString("en-IN", dateFmt)} ${e.toLocaleTimeString("en-IN", timeFmt)}`;
}

export function ScheduleBoard({
  reservations,
  bookings,
  machines,
  implementsList,
  operators,
  selectedIds,
  onToggleSelect,
  onReallocate,
  onRelease,
  onCreateWo,
}: ScheduleBoardProps) {
  const sorted = [...reservations].sort(
    (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
  );

  return (
    <ErpTable>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10" />
            <TableHead>Booking</TableHead>
            <TableHead>Machine & implement</TableHead>
            <TableHead>Operator</TableHead>
            <TableHead>Window</TableHead>
            <TableHead>Travel buffer</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                No scheduled reservations yet. Allocate a confirmed or queued booking below.
              </TableCell>
            </TableRow>
          ) : (
            sorted.map((res) => {
              const booking = bookings.find((b) => b.id === res.bookingId);
              const machine = machines.find((m) => m.id === res.machineId);
              const implement = res.implementId
                ? implementsList.find((i) => i.id === res.implementId)
                : undefined;
              const operator = res.operatorId
                ? operators.find((o) => o.id === res.operatorId)
                : undefined;
              const checked = selectedIds.includes(res.bookingId);

              return (
                <TableRow key={res.id} className={checked ? "bg-info/5" : undefined}>
                  <TableCell>
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => onToggleSelect(res.bookingId)}
                      aria-label={`Select ${res.bookingNo} for rain reschedule`}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="font-mono text-xs font-semibold">{res.bookingNo}</div>
                    <div className="text-xs text-muted-foreground">
                      {booking?.customerName} · {booking?.villageName}
                    </div>
                    {booking?.weatherNote ? (
                      <Badge
                        variant="outline"
                        className="mt-1 gap-1 border-info/30 bg-info/10 text-[10px] text-info"
                      >
                        <CloudRain className="size-3" />
                        {booking.weatherNote}
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-medium">{machine?.name ?? res.machineId}</div>
                    {implement ? (
                      <div className="text-xs text-muted-foreground">+ {implement.name}</div>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-sm">
                    {operator?.displayName ?? (
                      <span className="text-xs text-muted-foreground">Unassigned</span>
                    )}
                  </TableCell>
                  <TableCell className="tabular-nums text-xs">
                    {fmtWindow(res.startsAt, res.endsAt)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="gap-1 border-warning/30 bg-warning/10 text-xs text-warning-foreground"
                    >
                      <Route className="size-3" />+{res.travelBufferMinutes} min
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      {booking?.workOrderDraftNo ? (
                        <Badge
                          variant="outline"
                          className="border-success/30 bg-success/15 text-success"
                        >
                          {booking.workOrderDraftNo}
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onCreateWo(res.bookingId)}
                          title="Create Work Order draft for Phase 03"
                        >
                          <ClipboardPlus className="mr-1 size-3.5" />
                          WO draft
                        </Button>
                      )}
                      {booking ? (
                        <Button size="sm" variant="outline" onClick={() => onReallocate(booking)}>
                          Edit
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onRelease(res.bookingId)}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        title="Release reservation"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </ErpTable>
  );
}
