"use client";

import * as React from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  max as maxDate,
  min as minDate,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  PanelLeftClose,
  PanelLeftOpen,
  Tractor,
  User,
  Wrench,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatInr, type CustomerRef, type Machine, type ToolItem, type ToolRental } from "@/lib/domain/fleet";
import type {
  BookingRecord,
  OperatorRecord,
  ResourceReservation,
} from "@/lib/domain/orchestration";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Color palette (Google Calendar inspired, crisp in light & dark mode)
// ---------------------------------------------------------------------------

type EventPalette = {
  id: string;
  bar: string;
  dot: string;
  soft: string;
  border: string;
  text: string;
};

const ITEM_PALETTES: EventPalette[] = [
  {
    id: "blue",
    bar: "bg-[#1a73e8] text-white hover:bg-[#1557b0]",
    dot: "bg-[#1a73e8]",
    soft: "bg-[#e8f0fe] text-[#174ea6] dark:bg-[#1a73e8]/20 dark:text-[#8ab4f8]",
    border: "border-[#1a73e8]/40",
    text: "text-[#174ea6] dark:text-[#8ab4f8]",
  },
  {
    id: "emerald",
    bar: "bg-[#0b8043] text-white hover:bg-[#086334]",
    dot: "bg-[#0b8043]",
    soft: "bg-[#e6f4ea] text-[#0d652d] dark:bg-[#0b8043]/20 dark:text-[#81c995]",
    border: "border-[#0b8043]/40",
    text: "text-[#0d652d] dark:text-[#81c995]",
  },
  {
    id: "violet",
    bar: "bg-[#8e24aa] text-white hover:bg-[#6f1b86]",
    dot: "bg-[#8e24aa]",
    soft: "bg-[#f3e8fd] text-[#681da8] dark:bg-[#8e24aa]/20 dark:text-[#d7aefb]",
    border: "border-[#8e24aa]/40",
    text: "text-[#681da8] dark:text-[#d7aefb]",
  },
  {
    id: "amber",
    bar: "bg-[#f4511e] text-white hover:bg-[#d84315]",
    dot: "bg-[#f4511e]",
    soft: "bg-[#fce8e6] text-[#a50e0e] dark:bg-[#f4511e]/20 dark:text-[#ffab91]",
    border: "border-[#f4511e]/40",
    text: "text-[#a50e0e] dark:text-[#ffab91]",
  },
  {
    id: "teal",
    bar: "bg-[#007b83] text-white hover:bg-[#005f66]",
    dot: "bg-[#007b83]",
    soft: "bg-[#e4f7fb] text-[#005f66] dark:bg-[#007b83]/20 dark:text-[#78d9ec]",
    border: "border-[#007b83]/40",
    text: "text-[#005f66] dark:text-[#78d9ec]",
  },
  {
    id: "indigo",
    bar: "bg-[#3f51b5] text-white hover:bg-[#303f9f]",
    dot: "bg-[#3f51b5]",
    soft: "bg-[#e8eaf6] text-[#283593] dark:bg-[#3f51b5]/20 dark:text-[#9fa8da]",
    border: "border-[#3f51b5]/40",
    text: "text-[#283593] dark:text-[#9fa8da]",
  },
  {
    id: "rose",
    bar: "bg-[#d81b60] text-white hover:bg-[#ad1457]",
    dot: "bg-[#d81b60]",
    soft: "bg-[#fce4ec] text-[#880e4f] dark:bg-[#d81b60]/20 dark:text-[#f48fb1]",
    border: "border-[#d81b60]/40",
    text: "text-[#880e4f] dark:text-[#f48fb1]",
  },
  {
    id: "ochre",
    bar: "bg-[#c07a00] text-white hover:bg-[#9c6300]",
    dot: "bg-[#c07a00]",
    soft: "bg-[#fef7e0] text-[#7a4f01] dark:bg-[#c07a00]/20 dark:text-[#fdd663]",
    border: "border-[#c07a00]/40",
    text: "text-[#7a4f01] dark:text-[#fdd663]",
  },
];

const OVERDUE_PALETTE: EventPalette = {
  id: "overdue",
  bar: "bg-[#d93025] text-white hover:bg-[#b3261e]",
  dot: "bg-[#d93025]",
  soft: "bg-[#fce8e6] text-[#a50e0e] dark:bg-[#d93025]/25 dark:text-[#f28b82]",
  border: "border-[#d93025]/50",
  text: "text-[#a50e0e] dark:text-[#f28b82]",
};

function colorForKey(key: string): EventPalette {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return ITEM_PALETTES[Math.abs(hash) % ITEM_PALETTES.length];
}

// ---------------------------------------------------------------------------
// Types & event normalization
// ---------------------------------------------------------------------------

export type CalendarEventKind = "field_service" | "tool_rental";

export type ScheduleCalendarEvent = {
  id: string;
  kind: CalendarEventKind;
  refNo: string;
  itemKey: string;
  itemLabel: string;
  title: string;
  customerName: string;
  operatorName?: string;
  villageName?: string;
  status: string;
  isOverdue: boolean;
  isMultiDay: boolean;
  startsAt: Date;
  endsAt: Date;
  palette: EventPalette;
  meta?: {
    dailyRateInr?: number;
    depositInr?: number;
    rateLabel?: string;
  };
};

type ScheduleCalendarProps = {
  reservations: ResourceReservation[];
  bookings: BookingRecord[];
  machines?: Machine[];
  operators?: OperatorRecord[];
  tools?: ToolItem[];
  toolRentals?: ToolRental[];
  customers?: CustomerRef[];
};

function isSpanMultiDay(start: Date, end: Date): boolean {
  return differenceInCalendarDays(end, start) >= 1;
}

function buildEvents({
  reservations,
  bookings,
  machines = [],
  operators = [],
  tools = [],
  toolRentals = [],
  customers = [],
}: ScheduleCalendarProps): ScheduleCalendarEvent[] {
  const INACTIVE_BOOKING_STATUSES = new Set(["completed", "cancelled", "no_show"]);

  const fromReservations: ScheduleCalendarEvent[] = reservations
    .filter((r) => {
      const booking = bookings.find((b) => b.id === r.bookingId);
      return !booking || !INACTIVE_BOOKING_STATUSES.has(booking.status);
    })
    .map((r) => {
    const booking = bookings.find((b) => b.id === r.bookingId);
    const machine = machines.find((m) => m.id === r.machineId);
    const operator = r.operatorId ? operators.find((o) => o.id === r.operatorId) : undefined;
    const startsAt = new Date(r.startsAt);
    const endsAt = new Date(r.endsAt);
    const itemLabel = machine?.name ?? booking?.serviceName ?? r.bookingNo;
    const itemKey = machine ? `machine:${machine.id}` : `service:${booking?.serviceName ?? r.bookingNo}`;
    return {
      id: r.id,
      kind: "field_service",
      refNo: r.bookingNo,
      itemKey,
      itemLabel,
      title: booking?.serviceName ? `${itemLabel} · ${booking.serviceName}` : itemLabel,
      customerName: booking?.customerName ?? "Customer",
      operatorName: operator?.displayName,
      villageName: booking?.villageName || undefined,
      status: booking?.status ?? "scheduled",
      isOverdue: false,
      isMultiDay: isSpanMultiDay(startsAt, endsAt),
      startsAt,
      endsAt,
      palette: colorForKey(itemKey),
      meta: booking
        ? { rateLabel: `${formatInr(booking.agreedRateInr)}/${booking.pricingUnit}` }
        : undefined,
    };
  });

  const reservationBookingIds = new Set(reservations.map((r) => r.bookingId));
  const fromBookings: ScheduleCalendarEvent[] = bookings
    .filter((b) => {
      if (reservationBookingIds.has(b.id)) return false;
      if (INACTIVE_BOOKING_STATUSES.has(b.status)) return false;
      return Boolean((b.scheduledStart && b.scheduledEnd) || b.preferredDate);
    })
    .map((b) => {
      const hasExact = Boolean(b.scheduledStart && b.scheduledEnd);
      const startsAt = hasExact
        ? new Date(b.scheduledStart!)
        : startOfDay(new Date(`${b.preferredDate!}T09:00:00`));
      const endsAt = hasExact
        ? new Date(b.scheduledEnd!)
        : new Date(`${b.preferredDate!}T12:00:00`);
      const machine = b.assetId ? machines.find((m) => m.id === b.assetId) : undefined;
      const itemLabel = machine?.name ?? b.serviceName;
      const itemKey = machine ? `machine:${machine.id}` : `service:${b.serviceCode || b.serviceName}`;
      return {
        id: `booking-${b.id}`,
        kind: "field_service",
        refNo: b.bookingNo,
        itemKey,
        itemLabel,
        title: b.serviceName && b.serviceName !== itemLabel ? `${itemLabel} · ${b.serviceName}` : itemLabel,
        customerName: b.customerName,
        villageName: b.villageName || undefined,
        status: b.status,
        isOverdue: false,
        isMultiDay: isSpanMultiDay(startsAt, endsAt),
        startsAt,
        endsAt,
        palette: colorForKey(itemKey),
        meta: { rateLabel: `${formatInr(b.agreedRateInr)}/${b.pricingUnit}` },
      };
    });

  const fromRentals: ScheduleCalendarEvent[] = toolRentals
    .filter((r) => r.status === "checked_out" || r.status === "overdue" || r.status === "reserved")
    .map((r) => {
      const tool = tools.find((t) => t.id === r.toolId);
      const customer = customers.find((c) => c.id === r.customerId);
      const startsAt = new Date(r.checkedOutAt);
      const endsAt = new Date(r.returnedAt ?? r.dueBackAt);
      const isOverdue = r.status === "overdue";
      const itemLabel = tool?.name ?? "Rented tool";
      const itemKey = `tool:${r.toolId}`;
      return {
        id: `rental-${r.id}`,
        kind: "tool_rental",
        refNo: r.rentalNo,
        itemKey,
        itemLabel,
        title: itemLabel,
        customerName: customer?.displayName ?? "Customer",
        status: r.status,
        isOverdue,
        isMultiDay: true,
        startsAt,
        endsAt: endsAt < startsAt ? startsAt : endsAt,
        palette: isOverdue ? OVERDUE_PALETTE : colorForKey(itemKey),
        meta: {
          dailyRateInr: r.dailyRateInr,
          depositInr: r.depositInr,
        },
      };
    });

  return [...fromRentals, ...fromReservations, ...fromBookings].sort((a, b) => {
    const startDiff = a.startsAt.getTime() - b.startsAt.getTime();
    if (startDiff !== 0) return startDiff;
    const durA = a.endsAt.getTime() - a.startsAt.getTime();
    const durB = b.endsAt.getTime() - b.startsAt.getTime();
    return durB - durA;
  });
}

// ---------------------------------------------------------------------------
// Week-row lane layout algorithm (produces Google Calendar spanning bars)
// ---------------------------------------------------------------------------

type PlacedSegment = {
  event: ScheduleCalendarEvent;
  startCol: number; // 0..6
  span: number; // 1..7
  lane: number; // 0..N
  continuesLeft: boolean;
  continuesRight: boolean;
};

function layoutWeekSegments(
  weekDays: Date[],
  events: ScheduleCalendarEvent[],
): { segments: PlacedSegment[]; maxLane: number; dayCounts: number[] } {
  const weekStart = startOfDay(weekDays[0]);
  const weekEnd = endOfDay(weekDays[6]);

  const overlapping = events
    .filter((ev) => ev.startsAt <= weekEnd && ev.endsAt >= weekStart)
    .sort((a, b) => {
      if (a.isMultiDay !== b.isMultiDay) return a.isMultiDay ? -1 : 1;
      const startDiff = startOfDay(a.startsAt).getTime() - startOfDay(b.startsAt).getTime();
      if (startDiff !== 0) return startDiff;
      const spanA = differenceInCalendarDays(a.endsAt, a.startsAt);
      const spanB = differenceInCalendarDays(b.endsAt, b.startsAt);
      if (spanA !== spanB) return spanB - spanA;
      return a.startsAt.getTime() - b.startsAt.getTime();
    });

  const lanes: boolean[][] = [];
  const segments: PlacedSegment[] = [];
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];

  for (const ev of overlapping) {
    const clampedStart = maxDate([startOfDay(ev.startsAt), weekStart]);
    const clampedEnd = minDate([startOfDay(ev.endsAt), startOfDay(weekEnd)]);
    const startCol = Math.max(0, Math.min(6, differenceInCalendarDays(clampedStart, weekStart)));
    const endCol = Math.max(startCol, Math.min(6, differenceInCalendarDays(clampedEnd, weekStart)));
    const span = endCol - startCol + 1;

    for (let c = startCol; c <= endCol; c++) {
      dayCounts[c] += 1;
    }

    let lane = 0;
    while (true) {
      if (!lanes[lane]) lanes[lane] = Array(7).fill(false);
      let free = true;
      for (let c = startCol; c <= endCol; c++) {
        if (lanes[lane][c]) {
          free = false;
          break;
        }
      }
      if (free) break;
      lane += 1;
    }
    for (let c = startCol; c <= endCol; c++) {
      lanes[lane][c] = true;
    }

    segments.push({
      event: ev,
      startCol,
      span,
      lane,
      continuesLeft: startOfDay(ev.startsAt) < weekStart,
      continuesRight: startOfDay(ev.endsAt) > startOfDay(weekEnd),
    });
  }

  return { segments, maxLane: lanes.length, dayCounts };
}

function eventsOnDay(events: ScheduleCalendarEvent[], day: Date): ScheduleCalendarEvent[] {
  const s = startOfDay(day);
  const e = endOfDay(day);
  return events.filter((ev) => ev.startsAt <= e && ev.endsAt >= s);
}

const WEEKDAY_HEADERS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const MINI_WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const HOUR_START = 6;
const HOUR_END = 20;
const HOURS = Array.from({ length: HOUR_END - HOUR_START + 1 }, (_, i) => HOUR_START + i);
const MAX_VISIBLE_LANES = 3;
const HOUR_HEIGHT = 48; // px per hour in Week view

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ScheduleCalendar(props: ScheduleCalendarProps) {
  const [cursor, setCursor] = React.useState(() => new Date());
  const [view, setView] = React.useState<"month" | "week">("month");
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [showServices, setShowServices] = React.useState(true);
  const [showRentals, setShowRentals] = React.useState(true);
  const [hiddenItemKeys, setHiddenItemKeys] = React.useState<Set<string>>(() => new Set());
  const [activeEvent, setActiveEvent] = React.useState<ScheduleCalendarEvent | null>(null);
  const [overflowDay, setOverflowDay] = React.useState<Date | null>(null);

  const allEvents = React.useMemo(() => buildEvents(props), [props]);

  // Unique legend items grouped cleanly with their assigned color
  const legendItems = React.useMemo(() => {
    const map = new Map<string, { key: string; label: string; kind: CalendarEventKind; palette: EventPalette; count: number }>();
    for (const ev of allEvents) {
      const existing = map.get(ev.itemKey);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(ev.itemKey, {
          key: ev.itemKey,
          label: ev.itemLabel,
          kind: ev.kind,
          palette: ev.isOverdue ? colorForKey(ev.itemKey) : ev.palette,
          count: 1,
        });
      }
    }
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [allEvents]);

  const visibleEvents = React.useMemo(
    () =>
      allEvents.filter((ev) => {
        if (ev.kind === "field_service" && !showServices) return false;
        if (ev.kind === "tool_rental" && !showRentals) return false;
        if (hiddenItemKeys.has(ev.itemKey)) return false;
        return true;
      }),
    [allEvents, showServices, showRentals, hiddenItemKeys],
  );

  const toggleItem = (key: string) => {
    setHiddenItemKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Navigation
  const goPrev = () =>
    setCursor((d) => (view === "month" ? subMonths(d, 1) : subWeeks(d, 1)));
  const goNext = () =>
    setCursor((d) => (view === "month" ? addMonths(d, 1) : addWeeks(d, 1)));
  const goToday = () => setCursor(new Date());

  // Month grid weeks
  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const allGridDays = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const weeks: Date[][] = [];
  for (let i = 0; i < allGridDays.length; i += 7) {
    weeks.push(allGridDays.slice(i, i + 7));
  }

  // Week view days
  const weekStart = startOfWeek(cursor, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Header label
  const headerLabel =
    view === "month"
      ? format(cursor, "MMMM yyyy")
      : isSameMonth(weekDays[0], weekDays[6])
        ? format(weekDays[0], "MMMM yyyy")
        : `${format(weekDays[0], "MMM")} – ${format(weekDays[6], "MMM yyyy")}`;

  // Mini calendar days (matches current cursor month)
  const miniDays = eachDayOfInterval({
    start: startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 }),
  });

  // Week view time grid events
  const weekAllDayEvents = visibleEvents.filter((ev) => ev.isMultiDay || ev.kind === "tool_rental");
  const weekAllDayLayout = layoutWeekSegments(weekDays, weekAllDayEvents);

  const now = new Date();
  const nowMinutesFromStart = (now.getHours() - HOUR_START) * 60 + now.getMinutes();
  const showNowLine =
    nowMinutesFromStart >= 0 && nowMinutesFromStart <= (HOUR_END - HOUR_START + 1) * 60;

  return (
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-background shadow-soft">
      {/* Google Calendar Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-3 py-2.5 md:px-4">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={sidebarOpen ? "Hide calendar sidebar" : "Show calendar sidebar"}
            className="hidden lg:inline-flex"
            onClick={() => setSidebarOpen((v) => !v)}
          >
            {sidebarOpen ? <PanelLeftClose className="size-4" /> : <PanelLeftOpen className="size-4" />}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full px-4 font-medium"
            onClick={goToday}
          >
            Today
          </Button>
          <div className="flex items-center">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Previous"
              onClick={goPrev}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Next"
              onClick={goNext}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
          <h2 className="font-display text-base font-medium tracking-tight md:text-xl">
            {headerLabel}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-border/70 bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => setView("month")}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                view === "month"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setView("week")}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                view === "week"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Week
            </button>
          </div>
        </div>
      </div>

      {/* Main Body: Optional Left Sidebar + Calendar Canvas */}
      <div className="flex min-h-[34rem]">
        {sidebarOpen ? (
          <aside className="hidden w-60 shrink-0 flex-col gap-5 border-r border-border/70 bg-background p-3.5 lg:flex">
            {/* Mini Month Picker */}
            <div>
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-foreground">
                  {format(cursor, "MMMM yyyy")}
                </span>
                <div className="flex items-center">
                  <button
                    type="button"
                    className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    onClick={() => setCursor((d) => subMonths(d, 1))}
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    onClick={() => setCursor((d) => addMonths(d, 1))}
                    aria-label="Next month"
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 text-center text-[10px] font-medium text-muted-foreground">
                {MINI_WEEKDAYS.map((d, i) => (
                  <div key={i} className="py-1">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5 text-center">
                {miniDays.map((day) => {
                  const inMonth = isSameMonth(day, cursor);
                  const today = isToday(day);
                  const selected = isSameDay(day, cursor);
                  const hasEv = eventsOnDay(visibleEvents, day).length > 0;
                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => setCursor(day)}
                      className={cn(
                        "relative mx-auto flex size-7 items-center justify-center rounded-full text-[11px] tabular-nums transition-colors",
                        !inMonth && "text-muted-foreground/50",
                        inMonth && "text-foreground hover:bg-muted",
                        selected && !today && "bg-primary/15 font-semibold text-primary",
                        today && "bg-[#1a73e8] font-semibold text-white hover:bg-[#1557b0]",
                      )}
                    >
                      {format(day, "d")}
                      {hasEv && !today ? (
                        <span className="absolute bottom-0.5 size-1 rounded-full bg-[#1a73e8]/70" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Filters */}
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Calendars
              </p>
              <button
                type="button"
                onClick={() => setShowRentals((v) => !v)}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-muted/70"
              >
                <span
                  className={cn(
                    "size-3.5 rounded-[4px] border transition-colors",
                    showRentals
                      ? "border-[#0b8043] bg-[#0b8043]"
                      : "border-muted-foreground/50 bg-transparent",
                  )}
                />
                <span className="flex-1 truncate font-medium">Tool rentals</span>
                <span className="tabular-nums text-[10px] text-muted-foreground">
                  {allEvents.filter((e) => e.kind === "tool_rental").length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowServices((v) => !v)}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-muted/70"
              >
                <span
                  className={cn(
                    "size-3.5 rounded-[4px] border transition-colors",
                    showServices
                      ? "border-[#1a73e8] bg-[#1a73e8]"
                      : "border-muted-foreground/50 bg-transparent",
                  )}
                />
                <span className="flex-1 truncate font-medium">Field services</span>
                <span className="tabular-nums text-[10px] text-muted-foreground">
                  {allEvents.filter((e) => e.kind === "field_service").length}
                </span>
              </button>
            </div>

            {/* Rented Items Color Legend */}
            <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Rented items ({legendItems.length})
              </p>
              {legendItems.length === 0 ? (
                <p className="px-2 text-[11px] text-muted-foreground">
                  No rented tools or scheduled services yet.
                </p>
              ) : (
                legendItems.map((item) => {
                  const enabled = !hiddenItemKeys.has(item.key);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleItem(item.key)}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-opacity hover:bg-muted/70",
                        !enabled && "opacity-45",
                      )}
                    >
                      <span
                        className={cn(
                          "size-3 shrink-0 rounded-[3px] border",
                          enabled
                            ? cn("border-transparent", item.palette.dot)
                            : "border-muted-foreground/50 bg-transparent",
                        )}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      <span className="tabular-nums text-[10px] text-muted-foreground">
                        {item.count}
                      </span>
                    </button>
                  );
                })
              )}
              {allEvents.some((e) => e.isOverdue) ? (
                <div className="mt-2 flex items-center gap-2 px-2 pt-2 text-[11px] text-muted-foreground border-t border-border/50">
                  <span className={cn("size-2.5 rounded-full", OVERDUE_PALETTE.dot)} />
                  <span>Overdue rentals highlighted in red</span>
                </div>
              ) : null}
            </div>
          </aside>
        ) : null}

        {/* Calendar Grid Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Legend Strip */}
          {legendItems.length > 0 ? (
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border/60 px-3 py-2 lg:hidden">
              {legendItems.map((item) => {
                const enabled = !hiddenItemKeys.has(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleItem(item.key)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border/70 px-2.5 py-0.5 text-[11px] font-medium transition-opacity",
                      !enabled && "opacity-40",
                    )}
                  >
                    <span className={cn("size-2 rounded-full", item.palette.dot)} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {view === "month" ? (
            <div className="flex flex-1 flex-col">
              {/* Weekday Header */}
              <div className="grid grid-cols-7 border-b border-border/70 text-center">
                {WEEKDAY_HEADERS.map((label) => (
                  <div
                    key={label}
                    className="border-r border-border/40 py-2 text-[10px] font-semibold tracking-wider text-muted-foreground last:border-r-0"
                  >
                    {label}
                  </div>
                ))}
              </div>

              {/* Weeks */}
              <div className="flex flex-1 flex-col">
                {weeks.map((week, weekIdx) => {
                  const { segments, dayCounts } = layoutWeekSegments(week, visibleEvents);
                  const visibleSegments = segments.filter((s) => s.lane < MAX_VISIBLE_LANES);
                  const laneCount = Math.min(
                    MAX_VISIBLE_LANES,
                    visibleSegments.reduce((m, s) => Math.max(m, s.lane + 1), 0),
                  );

                  return (
                    <div
                      key={weekIdx}
                      className="relative flex min-h-[7.25rem] flex-1 flex-col border-b border-border/60 last:border-b-0"
                    >
                      {/* Background Day Cells */}
                      <div className="grid flex-1 grid-cols-7">
                        {week.map((day, colIdx) => {
                          const inMonth = isSameMonth(day, cursor);
                          const today = isToday(day);
                          return (
                            <div
                              key={day.toISOString()}
                              className={cn(
                                "flex flex-col border-r border-border/40 px-1.5 pt-1.5 last:border-r-0",
                                !inMonth && "bg-muted/20",
                              )}
                            >
                              <div className="flex items-center justify-center sm:justify-between">
                                <button
                                  type="button"
                                  onClick={() => setOverflowDay(day)}
                                  className={cn(
                                    "inline-flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-nums transition-colors hover:bg-muted",
                                    !inMonth && "text-muted-foreground/60",
                                    today &&
                                      "bg-[#1a73e8] text-white hover:bg-[#1557b0]",
                                  )}
                                >
                                  {format(day, "d")}
                                </button>
                                {colIdx === 0 && format(day, "d") === "1" ? (
                                  <span className="hidden text-[10px] font-medium text-muted-foreground sm:inline">
                                    {format(day, "MMM")}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Spanning Google Calendar Event Bars Overlay */}
                      <div
                        className="pointer-events-none absolute inset-x-0 top-8 grid grid-cols-7 gap-y-[3px] px-0.5"
                        style={{
                          gridTemplateRows: `repeat(${Math.max(laneCount, 1)}, 22px)`,
                        }}
                      >
                        {visibleSegments.map((seg) => {
                          const ev = seg.event;
                          const isPill = ev.isMultiDay || ev.kind === "tool_rental";
                          const titleText = `${ev.itemLabel} · ${ev.customerName} (${format(ev.startsAt, "d MMM")} – ${format(ev.endsAt, "d MMM")})`;

                          return (
                            <button
                              key={`${ev.id}-w${weekIdx}`}
                              type="button"
                              onClick={() => setActiveEvent(ev)}
                              title={titleText}
                              style={{
                                gridColumn: `${seg.startCol + 1} / span ${seg.span}`,
                                gridRow: seg.lane + 1,
                              }}
                              className={cn(
                                "pointer-events-auto flex h-[22px] items-center gap-1 overflow-hidden px-1.5 text-left text-[11px] font-medium leading-none transition-opacity hover:opacity-90",
                                isPill ? ev.palette.bar : cn("bg-transparent hover:bg-muted/80", ev.palette.text),
                                seg.continuesLeft ? "rounded-l-none -ml-0.5 pl-2" : "rounded-l-[5px] ml-0.5",
                                seg.continuesRight ? "rounded-r-none -mr-0.5 pr-2" : "rounded-r-[5px] mr-0.5",
                              )}
                            >
                              {!isPill ? (
                                <span
                                  className={cn("size-2 shrink-0 rounded-full", ev.palette.dot)}
                                  aria-hidden
                                />
                              ) : null}
                              <span className="truncate">
                                {!seg.continuesLeft && !isPill ? (
                                  <span className="mr-1 font-normal opacity-80 tabular-nums">
                                    {format(ev.startsAt, "HH:mm")}
                                  </span>
                                ) : null}
                                {ev.itemLabel}
                                {seg.span >= 2 || ev.kind === "tool_rental" ? (
                                  <span className="ml-1 font-normal opacity-90">
                                    · {ev.customerName}
                                  </span>
                                ) : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* "+N more" Overflow Row */}
                      {dayCounts.some((c) => c > MAX_VISIBLE_LANES) ? (
                        <div className="pointer-events-none absolute inset-x-0 bottom-1 grid grid-cols-7 px-1.5">
                          {week.map((day, colIdx) => {
                            const extra = dayCounts[colIdx] - MAX_VISIBLE_LANES;
                            if (extra <= 0) return <div key={colIdx} />;
                            return (
                              <button
                                key={colIdx}
                                type="button"
                                onClick={() => setOverflowDay(day)}
                                className="pointer-events-auto text-left text-[10px] font-semibold text-muted-foreground hover:text-foreground"
                              >
                                +{extra} more
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* WEEK VIEW (Google Calendar All-Day Strip + Hourly Time Grid) */
            <div className="flex flex-1 flex-col overflow-x-auto">
              <div className="min-w-[680px]">
                {/* Day Header */}
                <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-border/70">
                  <div className="border-r border-border/40" />
                  {weekDays.map((day) => {
                    const today = isToday(day);
                    return (
                      <div
                        key={day.toISOString()}
                        className="flex flex-col items-center gap-0.5 border-r border-border/40 py-2 last:border-r-0"
                      >
                        <span
                          className={cn(
                            "text-[10px] font-semibold tracking-wider",
                            today ? "text-[#1a73e8]" : "text-muted-foreground",
                          )}
                        >
                          {format(day, "EEE").toUpperCase()}
                        </span>
                        <span
                          className={cn(
                            "inline-flex size-8 items-center justify-center rounded-full text-sm font-medium tabular-nums",
                            today ? "bg-[#1a73e8] text-white" : "text-foreground",
                          )}
                        >
                          {format(day, "d")}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* All-Day / Multi-Day Rental Bar Strip */}
                {weekAllDayLayout.segments.length > 0 ? (
                  <div className="grid grid-cols-[56px_1fr] border-b border-border/70 bg-muted/15 py-1.5">
                    <div className="flex items-center justify-end pr-2 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Rentals
                    </div>
                    <div
                      className="grid grid-cols-7 gap-y-1 px-0.5"
                      style={{
                        gridTemplateRows: `repeat(${Math.max(weekAllDayLayout.maxLane, 1)}, 22px)`,
                      }}
                    >
                      {weekAllDayLayout.segments.map((seg) => {
                        const ev = seg.event;
                        return (
                          <button
                            key={`wk-${ev.id}`}
                            type="button"
                            onClick={() => setActiveEvent(ev)}
                            style={{
                              gridColumn: `${seg.startCol + 1} / span ${seg.span}`,
                              gridRow: seg.lane + 1,
                            }}
                            className={cn(
                              "flex h-[22px] items-center overflow-hidden px-2 text-left text-[11px] font-medium transition-opacity hover:opacity-90",
                              ev.palette.bar,
                              seg.continuesLeft ? "rounded-l-none" : "rounded-l-[5px] ml-0.5",
                              seg.continuesRight ? "rounded-r-none" : "rounded-r-[5px] mr-0.5",
                            )}
                          >
                            <span className="truncate">
                              {ev.itemLabel} · {ev.customerName}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {/* Hourly Grid */}
                <div className="relative grid max-h-[34rem] grid-cols-[56px_repeat(7,1fr)] overflow-y-auto">
                  {/* Hour labels column */}
                  <div className="border-r border-border/40">
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: HOUR_HEIGHT }}
                        className="relative pr-2 text-right"
                      >
                        <span className="relative -top-2 text-[10px] tabular-nums text-muted-foreground">
                          {format(new Date(2026, 0, 1, hour), "HH:mm")}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* 7 Day Columns */}
                  {weekDays.map((day) => {
                    const dayTimed = visibleEvents.filter(
                      (ev) => !ev.isMultiDay && ev.kind !== "tool_rental" && isSameDay(ev.startsAt, day),
                    );
                    const today = isToday(day);
                    return (
                      <div
                        key={day.toISOString()}
                        className="relative border-r border-border/40 last:border-r-0"
                        style={{ height: HOURS.length * HOUR_HEIGHT }}
                      >
                        {HOURS.map((hour) => (
                          <div
                            key={hour}
                            style={{ height: HOUR_HEIGHT }}
                            className="border-b border-border/30"
                          />
                        ))}

                        {today && showNowLine ? (
                          <div
                            className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                            style={{ top: (nowMinutesFromStart / 60) * HOUR_HEIGHT }}
                          >
                            <span className="-ml-1 size-2 rounded-full bg-[#d93025]" />
                            <span className="h-[2px] flex-1 bg-[#d93025]" />
                          </div>
                        ) : null}

                        {dayTimed.map((ev) => {
                          const startMins =
                            (ev.startsAt.getHours() - HOUR_START) * 60 + ev.startsAt.getMinutes();
                          const endMins =
                            (ev.endsAt.getHours() - HOUR_START) * 60 + ev.endsAt.getMinutes();
                          const top = Math.max(0, (startMins / 60) * HOUR_HEIGHT);
                          const height = Math.max(24, ((endMins - startMins) / 60) * HOUR_HEIGHT);
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => setActiveEvent(ev)}
                              style={{ top, height }}
                              className={cn(
                                "absolute inset-x-1 z-10 overflow-hidden rounded-md px-1.5 py-1 text-left text-[11px] font-medium shadow-sm transition-opacity hover:opacity-90",
                                ev.palette.bar,
                              )}
                            >
                              <div className="truncate leading-tight">{ev.itemLabel}</div>
                              <div className="truncate text-[10px] font-normal opacity-90">
                                {format(ev.startsAt, "HH:mm")}–{format(ev.endsAt, "HH:mm")}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Event Details Dialog */}
      <Dialog open={!!activeEvent} onOpenChange={(open) => !open && setActiveEvent(null)}>
        <DialogContent className="sm:max-w-md">
          {activeEvent ? (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn("size-3.5 shrink-0 rounded-[4px]", activeEvent.palette.dot)}
                  />
                  <DialogTitle className="truncate">{activeEvent.itemLabel}</DialogTitle>
                </div>
                <DialogDescription className="flex items-center gap-2 pt-1">
                  <Badge variant="outline" className="capitalize">
                    {activeEvent.kind === "tool_rental" ? (
                      <Wrench className="mr-1 size-3" />
                    ) : (
                      <Tractor className="mr-1 size-3" />
                    )}
                    {activeEvent.kind === "tool_rental" ? "Tool rental" : "Field service"}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={cn(
                      "capitalize",
                      activeEvent.isOverdue && "border-[#d93025]/40 bg-[#d93025]/10 text-[#d93025]",
                    )}
                  >
                    {activeEvent.status.replace("_", " ")}
                  </Badge>
                  <span className="font-mono text-xs">{activeEvent.refNo}</span>
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 pt-1 text-sm">
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div>
                    <div className="font-medium">
                      {isSameDay(activeEvent.startsAt, activeEvent.endsAt)
                        ? `${format(activeEvent.startsAt, "EEEE, d MMM yyyy")} · ${format(activeEvent.startsAt, "HH:mm")} – ${format(activeEvent.endsAt, "HH:mm")}`
                        : `${format(activeEvent.startsAt, "d MMM yyyy, HH:mm")} → ${format(activeEvent.endsAt, "d MMM yyyy, HH:mm")}`}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {Math.max(1, differenceInCalendarDays(activeEvent.endsAt, activeEvent.startsAt) + 1)}{" "}
                      day period
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <User className="size-4 shrink-0 text-muted-foreground" />
                  <span>
                    <span className="font-medium">{activeEvent.customerName}</span>
                    {activeEvent.villageName ? (
                      <span className="text-muted-foreground"> · {activeEvent.villageName}</span>
                    ) : null}
                  </span>
                </div>

                {activeEvent.operatorName ? (
                  <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                    <CalendarDays className="size-4 shrink-0" />
                    <span>Operator: {activeEvent.operatorName}</span>
                  </div>
                ) : null}

                {activeEvent.meta ? (
                  <div className="rounded-xl border border-border/70 bg-muted/40 p-3 text-xs">
                    {activeEvent.kind === "tool_rental" ? (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Rate / Deposit</span>
                        <span className="font-semibold tabular-nums">
                          {formatInr(activeEvent.meta.dailyRateInr ?? 0)}/day · Deposit{" "}
                          {formatInr(activeEvent.meta.depositInr ?? 0)}
                        </span>
                      </div>
                    ) : (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Agreed rate</span>
                        <span className="font-semibold tabular-nums">
                          {activeEvent.meta.rateLabel}
                        </span>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Overflow Day Dialog ("+N more" or clicking day number) */}
      <Dialog open={!!overflowDay} onOpenChange={(open) => !open && setOverflowDay(null)}>
        <DialogContent className="sm:max-w-md">
          {overflowDay ? (
            <>
              <DialogHeader>
                <DialogTitle>{format(overflowDay, "EEEE, d MMMM yyyy")}</DialogTitle>
                <DialogDescription>
                  All rented items and field services active on this day.
                </DialogDescription>
              </DialogHeader>
              <div className="max-h-80 space-y-2 overflow-y-auto pt-1">
                {eventsOnDay(visibleEvents, overflowDay).length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No rentals or scheduled services on this day.
                  </p>
                ) : (
                  eventsOnDay(visibleEvents, overflowDay).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setOverflowDay(null);
                        setActiveEvent(ev);
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors hover:bg-muted/60",
                        ev.palette.border,
                      )}
                    >
                      <span className={cn("h-8 w-1.5 shrink-0 rounded-full", ev.palette.dot)} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{ev.itemLabel}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {ev.customerName} · {format(ev.startsAt, "d MMM")} – {format(ev.endsAt, "d MMM")}
                        </div>
                      </div>
                      <Badge variant="outline" className="shrink-0 capitalize text-[10px]">
                        {ev.kind === "tool_rental" ? "Rental" : "Service"}
                      </Badge>
                    </button>
                  ))
                )}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
