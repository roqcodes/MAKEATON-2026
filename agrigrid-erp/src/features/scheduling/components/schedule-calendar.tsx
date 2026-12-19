"use client";

import * as React from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  startOfDay,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FleetPanel } from "@/features/fleet/components/fleet-panel";
import type { BookingRecord, ResourceReservation } from "@/lib/domain/orchestration";
import { cn } from "@/lib/utils";

export type ScheduleCalendarEvent = {
  id: string;
  bookingId: string;
  bookingNo: string;
  title: string;
  subtitle: string;
  startsAt: Date;
  endsAt: Date;
};

function buildEvents(
  reservations: ResourceReservation[],
  bookings: BookingRecord[],
): ScheduleCalendarEvent[] {
  const fromReservations = reservations.map((r) => {
    const booking = bookings.find((b) => b.id === r.bookingId);
    return {
      id: r.id,
      bookingId: r.bookingId,
      bookingNo: r.bookingNo,
      title: booking?.serviceName ?? r.bookingNo,
      subtitle: booking?.customerName ?? "",
      startsAt: new Date(r.startsAt),
      endsAt: new Date(r.endsAt),
    };
  });

  const reservationBookingIds = new Set(reservations.map((r) => r.bookingId));
  const fromBookings = bookings
    .filter(
      (b) =>
        b.scheduledStart &&
        b.scheduledEnd &&
        !reservationBookingIds.has(b.id) &&
        (b.status === "scheduled" || b.status === "confirmed"),
    )
    .map((b) => ({
      id: `booking-${b.id}`,
      bookingId: b.id,
      bookingNo: b.bookingNo,
      title: b.serviceName,
      subtitle: b.customerName,
      startsAt: new Date(b.scheduledStart!),
      endsAt: new Date(b.scheduledEnd!),
    }));

  return [...fromReservations, ...fromBookings].sort(
    (a, b) => a.startsAt.getTime() - b.startsAt.getTime(),
  );
}

function eventsOnDay(events: ScheduleCalendarEvent[], day: Date) {
  const dayStart = startOfDay(day);
  const dayEnd = endOfDay(day);
  return events.filter((e) => e.startsAt <= dayEnd && e.endsAt >= dayStart);
}

type ScheduleCalendarProps = {
  reservations: ResourceReservation[];
  bookings: BookingRecord[];
};

const WEEKDAY_LABELS = [
  { full: "Mon", short: "M" },
  { full: "Tue", short: "T" },
  { full: "Wed", short: "W" },
  { full: "Thu", short: "T" },
  { full: "Fri", short: "F" },
  { full: "Sat", short: "S" },
  { full: "Sun", short: "S" },
];

export function ScheduleCalendar({ reservations, bookings }: ScheduleCalendarProps) {
  const [month, setMonth] = React.useState(() => startOfMonth(new Date()));
  const [selectedDay, setSelectedDay] = React.useState<Date | null>(null);

  const events = React.useMemo(
    () => buildEvents(reservations, bookings),
    [reservations, bookings],
  );

  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const selectedEvents = selectedDay ? eventsOnDay(events, selectedDay) : [];

  return (
    <div className="space-y-3">
      <FleetPanel flushBody className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5 md:px-4">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Previous month"
            onClick={() => setMonth((m) => subMonths(m, 1))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <h2 className="font-display text-sm font-semibold tracking-tight md:text-base">
            {format(month, "MMMM yyyy")}
          </h2>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => {
                const today = startOfMonth(new Date());
                setMonth(today);
                setSelectedDay(new Date());
              }}
            >
              Today
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Next month"
              onClick={() => setMonth((m) => addMonths(m, 1))}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-border/60 bg-muted/30 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {WEEKDAY_LABELS.map((d) => (
            <div key={d.full} className="px-1 py-2">
              <span className="sm:hidden">{d.short}</span>
              <span className="hidden sm:inline">{d.full}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {days.map((day) => {
            const dayEvents = eventsOnDay(events, day);
            const inMonth = isSameMonth(day, month);
            const selected = selectedDay ? isSameDay(day, selectedDay) : false;
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={cn(
                  "flex min-h-[3.5rem] flex-col items-center border-b border-r border-border/40 p-1 text-left transition-colors hover:bg-muted/40 sm:min-h-[5.5rem] sm:items-stretch sm:p-1.5 md:min-h-[6.5rem] md:p-2",
                  !inMonth && "bg-muted/20 text-muted-foreground",
                  selected && "bg-primary/5 ring-1 ring-inset ring-primary/30",
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-md text-xs font-medium tabular-nums",
                    isToday(day) && "bg-primary text-primary-foreground",
                  )}
                >
                  {format(day, "d")}
                </span>
                {dayEvents.length > 0 ? (
                  <div className="mt-1 flex flex-wrap justify-center gap-0.5 sm:hidden">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <span
                        key={ev.id}
                        className="size-1.5 rounded-full bg-primary"
                        aria-hidden
                      />
                    ))}
                    {dayEvents.length > 3 ? (
                      <span className="text-[9px] leading-none text-muted-foreground">+</span>
                    ) : null}
                  </div>
                ) : null}
                <ul className="mt-1 hidden space-y-0.5 sm:block">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <li
                      key={ev.id}
                      className="truncate rounded-md bg-primary/10 px-1 py-0.5 text-[10px] font-medium text-primary md:text-[11px]"
                      title={`${ev.bookingNo} · ${ev.title}`}
                    >
                      {format(ev.startsAt, "HH:mm")} {ev.bookingNo}
                    </li>
                  ))}
                  {dayEvents.length > 3 ? (
                    <li className="px-1 text-[10px] text-muted-foreground">
                      +{dayEvents.length - 3} more
                    </li>
                  ) : null}
                </ul>
              </button>
            );
          })}
        </div>
      </FleetPanel>

      <FleetPanel title={selectedDay ? format(selectedDay, "EEEE, d MMMM") : "Select a day"}>
        {!selectedDay ? (
          <p className="text-sm text-muted-foreground">Click a day to see scheduled jobs.</p>
        ) : selectedEvents.length === 0 ? (
          <p className="text-sm text-muted-foreground">No jobs scheduled for this day.</p>
        ) : (
          <ul className="space-y-2">
            {selectedEvents.map((ev) => (
              <li
                key={ev.id}
                className="rounded-xl border border-border/60 bg-background px-3 py-2.5 text-sm shadow-soft"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-xs font-semibold">{ev.bookingNo}</span>
                  <span className="tabular-nums text-xs text-muted-foreground">
                    {format(ev.startsAt, "HH:mm")} – {format(ev.endsAt, "HH:mm")}
                  </span>
                </div>
                <p className="mt-0.5 font-medium">{ev.title}</p>
                {ev.subtitle ? (
                  <p className="text-xs text-muted-foreground">{ev.subtitle}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </FleetPanel>
    </div>
  );
}