"use client";


import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { CalendarClock, CalendarPlus, CloudRain, Hourglass, UserCheck } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import {
  TableControlsBar,
  TablePagination,
  useTableControls,
  type FilterOption,
  type SortOption,
} from "@/components/erp/table-controls";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DispatchBookings } from "@/app/(erp)/bookings/dispatch-bookings";
import { QueuePositionBadge } from "@/features/bookings/components/queue-position-badge";
import { fetchBookingFormOptionsAction } from "@/features/bookings/actions";
import type { BookingFormOptions } from "@/lib/services/bookings";
import { useOrchestration } from "@/features/orchestration/orchestration-store";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { ConflictAlert } from "@/features/scheduling/components/conflict-alert";
import { RainRescheduleDialog } from "@/features/scheduling/components/rain-reschedule-dialog";
import { ResourcePicker } from "@/features/scheduling/components/resource-picker";
import { ScheduleBoard } from "@/features/scheduling/components/schedule-board";
import { ScheduleCalendar } from "@/features/scheduling/components/schedule-calendar";
import { FleetTabTrigger, FleetTabsList } from "@/features/fleet/components/fleet-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { compareQueueOrder, type BookingRecord } from "@/lib/domain/orchestration";

const READY_FILTERS: FilterOption[] = [
  { value: "confirmed", label: "Confirmed" },
  { value: "queued", label: "Queued" },
];

const READY_SORTS: SortOption<BookingRecord>[] = [
  { value: "queue", label: "Queue order", compare: compareQueueOrder },
  { value: "customer", label: "Customer", compare: (a, b) => a.customerName.localeCompare(b.customerName) },
  { value: "bookingNo", label: "Booking #", compare: (a, b) => a.bookingNo.localeCompare(b.bookingNo) },
  { value: "travel", label: "Travel buffer", compare: (a, b) => a.travelBufferMinutes - b.travelBufferMinutes },
];

export default function SchedulePage() {
  const {
    state,
    lastConflict,
    clearConflict,
    allocateSchedule,
    releaseReservations,
    rescheduleForRain,
    createWorkOrderDraft,
  } = useOrchestration();
  const fleet = useWorkspace().fleet;

  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [rainOpen, setRainOpen] = React.useState(false);
  const [allocateTarget, setAllocateTarget] = React.useState<BookingRecord | null>(null);
  const [bookingOptions, setBookingOptions] = React.useState<BookingFormOptions | null>(null);

  React.useEffect(() => {
    void fetchBookingFormOptionsAction().then(setBookingOptions);
  }, []);

  const waitingToSchedule = React.useMemo(
    () =>
      state.bookings
        .filter((b) => b.status === "queued" || b.status === "confirmed")
        .sort(compareQueueOrder),
    [state.bookings],
  );
  const readyTable = useTableControls({
    items: waitingToSchedule,
    searchText: (b) => `${b.bookingNo} ${b.customerName} ${b.serviceName} ${b.villageName}`,
    filterValue: (b) => b.status,
    sortOptions: READY_SORTS,
    defaultSort: "queue",
  });

  const toggleSelect = (bookingId: string) => {
    setSelectedIds((prev) =>
      prev.includes(bookingId) ? prev.filter((id) => id !== bookingId) : [...prev, bookingId],
    );
  };

  return (
    <Tabs defaultValue="dispatch" className="flex flex-1 flex-col">
      <PageHeader
        title="Schedule & dispatch"
        toolbar={
          <FleetTabsList>
            <FleetTabTrigger value="dispatch">Dispatch</FleetTabTrigger>
            <FleetTabTrigger value="calendar">Calendar</FleetTabTrigger>
            <FleetTabTrigger value="queue">Queue &amp; confirm</FleetTabTrigger>
          </FleetTabsList>
        }
        actions={
          <Button
            variant="outline"
            disabled={selectedIds.length === 0}
            onClick={() => setRainOpen(true)}
          >
            <CloudRain className="mr-1.5 size-4" />
            Rain reschedule ({selectedIds.length})
          </Button>
        }
      />

      <div className="erp-page-body">
        <ConflictAlert message={lastConflict} onDismiss={clearConflict} />

        <StatStrip>
          <Stat compact icon={CalendarClock} label="Active reservations" value={String(state.reservations.length)} />
          <Stat compact icon={Hourglass} tone="info" label="Waiting to allocate" value={String(waitingToSchedule.length)} />
          <Stat compact icon={UserCheck} tone="success" label="Available operators" value={String(state.operators.filter((o) => o.isActive).length)} />
        </StatStrip>

        <div className="space-y-3">
          <TabsContent value="dispatch" className="mt-0 space-y-3 data-[state=inactive]:hidden">
            <section className="space-y-3">
              <h2 className="text-base font-semibold">Dispatch board</h2>
              <ScheduleBoard
                reservations={state.reservations}
                bookings={state.bookings}
                machines={state.machines}
                implementsList={state.implements}
                operators={state.operators}
                selectedIds={selectedIds}
                onToggleSelect={toggleSelect}
                onReallocate={(booking) => setAllocateTarget(booking)}
                onRelease={releaseReservations}
                onCreateWo={createWorkOrderDraft}
              />
            </section>

            <section className="space-y-3">
              <h2 className="text-base font-semibold">
                Ready to schedule ({waitingToSchedule.length})
              </h2>
              <TableControlsBar
                controls={readyTable}
                placeholder="Search booking #, customer, village…"
                filterLabel="Status"
                filterOptions={READY_FILTERS}
                sortOptions={READY_SORTS}
              />
              <ErpTable>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Queue</TableHead>
                      <TableHead>Booking</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Service</TableHead>
                      <TableHead>Village</TableHead>
                      <TableHead className="text-right">Travel buffer</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {readyTable.pageItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                          {readyTable.hasActiveFilters
                            ? "No bookings match your search or filter."
                            : "No bookings waiting to be scheduled."}
                        </TableCell>
                      </TableRow>
                    ) : (
                      readyTable.pageItems.map((b) => (
                      <TableRow key={b.id}>
                        <TableCell>
                          <QueuePositionBadge position={b.queuePosition} />
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold">{b.bookingNo}</TableCell>
                        <TableCell className="font-medium">{b.customerName}</TableCell>
                        <TableCell className="text-sm">{b.serviceName}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {b.villageName} · {b.areaAcres} ac
                        </TableCell>
                        <TableCell className="tabular-nums text-right text-xs">
                          +{b.travelBufferMinutes} min
                        </TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" onClick={() => setAllocateTarget(b)}>
                            <CalendarPlus className="mr-1.5 size-3.5" />
                            Allocate
                          </Button>
                        </TableCell>
                      </TableRow>
                    )))}
                  </TableBody>
                </Table>
              </ErpTable>
              <TablePagination controls={readyTable} />
            </section>
          </TabsContent>

          <TabsContent value="calendar" className="mt-0 data-[state=inactive]:hidden">
            <ScheduleCalendar
              reservations={state.reservations}
              bookings={state.bookings}
              machines={state.machines}
              operators={state.operators}
              tools={fleet.tools}
              toolRentals={fleet.toolRentals}
              customers={fleet.customers}
            />
          </TabsContent>

          <TabsContent value="queue" className="mt-0 data-[state=inactive]:hidden">
            <p className="text-sm text-muted-foreground">
              Session quotes, fair queue order, Hindi confirmations, and status audit for this dispatch
              window. Saved bookings also appear on Bookings.
            </p>
            {bookingOptions ? (
              <DispatchBookings options={bookingOptions} />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">Loading queue tools…</p>
            )}
          </TabsContent>
        </div>
      </div>

      <ResourcePicker
        open={!!allocateTarget}
        onOpenChange={(open) => !open && setAllocateTarget(null)}
        booking={allocateTarget}
        machines={state.machines}
        implementsList={state.implements}
        operators={state.operators}
        villages={state.villages}
        conflictMessage={lastConflict}
        onClearConflict={clearConflict}
        onSubmit={allocateSchedule}
      />

      <RainRescheduleDialog
        open={rainOpen}
        onOpenChange={setRainOpen}
        selectedBookingIds={selectedIds}
        onSubmit={async (input) => {
          const ok = await rescheduleForRain(input);
          if (ok) setSelectedIds([]);
          return ok;
        }}
      />
    </Tabs>
  );
}
