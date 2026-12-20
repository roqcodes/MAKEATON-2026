import type { OperatorTimeEntry } from "@/lib/domain/finance";
import type { WorkOrder, WorkOrderStatus } from "@/lib/domain/operations";
import type { StaffSession } from "@/lib/auth/session";
import { getStaffSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type OperatorProfile = {
  id: string;
  displayName: string;
  skills: string[];
  hourlyRateInr: number;
  isActive: boolean;
};

export type OperatorLeaveBlock = {
  id: string;
  startsAt: string;
  endsAt: string;
  reason: string;
};

export type OperatorSnapshot = {
  error: string | null;
  session: StaffSession | null;
  profile: OperatorProfile | null;
  jobs: WorkOrder[];
  fuelLitersByJob: Record<string, number>;
  timeEntries: OperatorTimeEntry[];
  leave: OperatorLeaveBlock[];
};

function one<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function workStatus(status: string): WorkOrderStatus {
  if (status === "assigned") return "scheduled";
  const known: WorkOrderStatus[] = [
    "draft",
    "scheduled",
    "in_progress",
    "paused",
    "disputed",
    "completed",
    "cancelled",
  ];
  return known.includes(status as WorkOrderStatus) ? (status as WorkOrderStatus) : "draft";
}

function empty(session: StaffSession | null, error: string | null = null): OperatorSnapshot {
  return {
    error,
    session,
    profile: null,
    jobs: [],
    fuelLitersByJob: {},
    timeEntries: [],
    leave: [],
  };
}

export async function loadOperatorWorkspace(): Promise<OperatorSnapshot> {
  const session = await getStaffSession();
  if (!session) return empty(null, "Sign in to open field jobs.");
  if (!session.operatorId) {
    return empty(session, "This login is not linked to an operator profile. Ask the office to complete staff onboarding.");
  }

  try {
    const supabase = await createClient();
    const orgId = session.organizationId;
    const operatorId = session.operatorId;

    const [operatorRes, jobsRes, metersRes, measuresRes, farmerConfRes, eventsRes, fuelRes, timeRes, leaveRes, assetsRes] =
      await Promise.all([
        supabase.from("operators").select("*").eq("id", operatorId).maybeSingle(),
        supabase
          .from("work_orders")
          .select(
            "id, work_order_no, status, started_at, completed_at, disputed_reason, assigned_operator_id, booking_id, bookings(booking_no, asset_id, estimated_quantity, scheduled_start, agreed_rate_inr, customers(display_name, phone), fields(label), villages(name), service_catalog_items(code, name)), operators(display_name)",
          )
          .eq("organization_id", orgId)
          .eq("assigned_operator_id", operatorId)
          .order("updated_at", { ascending: false }),
        supabase.from("meter_readings").select("*").eq("organization_id", orgId),
        supabase.from("field_measurements").select("*").eq("organization_id", orgId),
        supabase.from("farmer_confirmations").select("*").eq("organization_id", orgId),
        supabase.from("work_order_events").select("*").eq("organization_id", orgId),
        supabase.from("fuel_transactions").select("work_order_id, liters").eq("organization_id", orgId),
        supabase
          .from("operator_time_entries")
          .select("*, work_orders(work_order_no)")
          .eq("organization_id", orgId)
          .eq("operator_id", operatorId),
        supabase.from("operator_availability").select("*").eq("organization_id", orgId).eq("operator_id", operatorId),
        supabase.from("assets").select("id, name").eq("organization_id", orgId),
      ]);

    const jobRows = (jobsRes.data ?? []) as Record<string, unknown>[];
    const jobIds = new Set(jobRows.map((row) => String(row.id)));
    const bookingIds = jobRows.map((row) => String(row.booking_id)).filter(Boolean);

    const resourcesRes = bookingIds.length
      ? await supabase
          .from("booking_resources")
          .select("booking_id, asset_id, role")
          .eq("organization_id", orgId)
          .in("booking_id", bookingIds)
      : { data: [] as Record<string, unknown>[] };
    const assetName = new Map(
      ((assetsRes.data ?? []) as { id: string; name: string }[]).map((row) => [String(row.id), String(row.name)]),
    );

    const meterRows = (metersRes.data ?? []) as Record<string, unknown>[];
    const measureRows = (measuresRes.data ?? []) as Record<string, unknown>[];
    const confirmRows = (farmerConfRes.data ?? []) as Record<string, unknown>[];
    const eventRows = (eventsRes.data ?? []) as Record<string, unknown>[];
    const resourceRows = (resourcesRes.data ?? []) as Record<string, unknown>[];

    const jobs: WorkOrder[] = jobRows.map((row) => {
      const booking = one(row.bookings as Record<string, unknown> | Record<string, unknown>[] | null);
      const customer = booking ? one(booking.customers as { display_name: string; phone: string | null } | null) : null;
      const field = booking ? one(booking.fields as { label: string | null } | null) : null;
      const village = booking ? one(booking.villages as { name: string } | null) : null;
      const service = booking ? one(booking.service_catalog_items as { code: string; name: string } | null) : null;
      const operator = one(row.operators as { display_name: string } | null);
      const id = String(row.id);
      const meters = meterRows
        .filter((m) => String(m.work_order_id) === id)
        .sort((a, b) => String(b.captured_at ?? "").localeCompare(String(a.captured_at ?? "")));
      const start = meters.find((m) => m.reading_type === "start");
      const end = meters.find((m) => m.reading_type === "end");
      const woMeasures = measureRows
        .filter((m) => String(m.work_order_id) === id)
        .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")));
      const measure = woMeasures[0];
      const woConfirmations = confirmRows
        .filter((m) => String(m.work_order_id) === id)
        .sort((a, b) => String(b.confirmed_at ?? "").localeCompare(String(a.confirmed_at ?? "")));
      const confirmation = woConfirmations[0];
      const primary = resourceRows.find((r) => String(r.booking_id) === String(row.booking_id) && r.role === "primary");
      const effectiveAssetId = String(primary?.asset_id ?? booking?.asset_id ?? "");
      const linkedAssetName = effectiveAssetId ? assetName.get(effectiveAssetId) ?? "" : "";
      const woEvents = eventRows
        .filter((e) => String(e.work_order_id) === id)
        .sort((a, b) => String(b.recorded_at ?? "").localeCompare(String(a.recorded_at ?? "")));
      const lastPause = woEvents.find((e) => e.event_type === "paused");
      const rawPauseReason = (lastPause?.payload as { reason?: string } | null)?.reason;
      const pauseReason =
        row.status === "paused" &&
        (rawPauseReason === "rain" || rawPauseReason === "breakdown" || rawPauseReason === "operator_wait")
          ? rawPauseReason
          : undefined;
      return {
        id,
        workOrderNo: String(row.work_order_no),
        bookingNo: String(booking?.booking_no ?? ""),
        serviceCode: (() => {
          const c = String(service?.code ?? linkedAssetName ?? "").toUpperCase();
          if (c.includes("DRILL")) return "SEED_DRILL" as const;
          if (c.includes("REAP")) return "STRAW_REAPER" as const;
          if (c.includes("COMBINE") || c.includes("HARVEST")) return "COMBINE" as const;
          return "TRACTOR_ROTAVATOR" as const;
        })(),
        serviceName: service?.name ?? (linkedAssetName || "Field service"),
        customerName: customer?.display_name ?? "",
        customerPhone: customer?.phone ?? "",
        villageName: village?.name ?? "",
        fieldLabel: field?.label ?? "",
        bookedAcres: Number(booking?.estimated_quantity ?? 0),
        machineId: effectiveAssetId,
        machineName: linkedAssetName,
        assignedOperatorId: operatorId,
        operatorName: operator?.display_name ?? session.displayName,
        scheduledDate: String(booking?.scheduled_start ?? row.started_at ?? ""),
        status: workStatus(String(row.status)),
        pauseReason,
        meterStart: start ? Number(start.engine_hours) : undefined,
        meterEnd: end ? Number(end.engine_hours) : undefined,
        measurement: measure
          ? {
              areaAcres: Number(measure.area_acres),
              farmerClaimedAcres:
                measure.farmer_claimed_acres == null ? undefined : Number(measure.farmer_claimed_acres),
              idleMinutes: Number(measure.idle_minutes ?? 0),
              isDisputed: Boolean(measure.is_disputed),
            }
          : undefined,
        farmerConfirmation: confirmation
          ? {
              farmerName: String(confirmation.farmer_name ?? customer?.display_name ?? "Farmer"),
              method: "manual",
              otpVerified: true,
              confirmedAt: String(confirmation.confirmed_at ?? ""),
            }
          : undefined,
        evidence: [],
        events: woEvents.map((e) => ({
          id: String(e.id),
          eventType: "created" as const,
          summary: String(e.event_type ?? ""),
          actor: "operator",
          recordedAt: String(e.recorded_at ?? ""),
        })),
      };
    });

    const fuelLitersByJob: Record<string, number> = {};
    for (const row of (fuelRes.data ?? []) as { work_order_id: string | null; liters: number }[]) {
      if (!row.work_order_id || !jobIds.has(String(row.work_order_id))) continue;
      const key = String(row.work_order_id);
      fuelLitersByJob[key] = (fuelLitersByJob[key] ?? 0) + Number(row.liters ?? 0);
    }

    const operatorRow = operatorRes.data as Record<string, unknown> | null;
    const profile: OperatorProfile | null = operatorRow
      ? {
          id: String(operatorRow.id),
          displayName: String(operatorRow.display_name ?? session.displayName),
          skills: Array.isArray(operatorRow.skills) ? (operatorRow.skills as string[]) : [],
          hourlyRateInr: Number(operatorRow.hourly_rate_inr ?? 0),
          isActive: operatorRow.is_active !== false,
        }
      : null;

    const timeEntries: OperatorTimeEntry[] = ((timeRes.data ?? []) as Record<string, unknown>[]).map((row) => {
      const wo = one(row.work_orders as { work_order_no: string } | null);
      return {
        id: String(row.id),
        operatorId,
        operatorName: profile?.displayName ?? session.displayName,
        workOrderRef: wo?.work_order_no ?? "",
        hoursHundredths: Math.round(Number(row.hours) * 100),
        ratePaisePerHour: Math.round(Number(row.rate_inr ?? 0) * 100),
        totalPaise: Math.round(Number(row.total_inr ?? 0) * 100),
        workedOn: String(row.worked_on ?? row.created_at ?? ""),
        status: (row.status as OperatorTimeEntry["status"]) ?? "pending",
      };
    });

    const leave: OperatorLeaveBlock[] = ((leaveRes.data ?? []) as Record<string, unknown>[]).map((row) => {
      const range = String(row.unavailable_range ?? "");
      const parts = range.replace(/[\[\]\(\)"]/g, "").split(",");
      return {
        id: String(row.id),
        startsAt: (parts[0] ?? "").trim(),
        endsAt: (parts[1] ?? "").trim(),
        reason: String(row.reason ?? ""),
      };
    });

    return {
      error: jobsRes.error?.message ?? operatorRes.error?.message ?? null,
      session,
      profile,
      jobs,
      fuelLitersByJob,
      timeEntries,
      leave,
    };
  } catch (err) {
    return empty(session, err instanceof Error ? err.message : "Could not load field jobs.");
  }
}
