"use server";

import { revalidatePath } from "next/cache";

import { buildHindiBookingConfirmation } from "@/lib/domain/messages/hi";
import type { ServiceResult } from "@/lib/services/interfaces";
import { getOrgContext } from "@/lib/services/org";
import { uploadImageDataUrl } from "@/lib/server/storage-media";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  AddExpenseInput,
  CreateInvoiceInput,
  CreateLoanInput,
  CreateSubsidyInput,
  DeferredPromiseInput,
  RecordPaymentInput,
  SettleDepositInput,
  UpsertRateCardInput,
} from "@/lib/validation/finance";
import type {
  AdjustPartsStockInput,
  CheckoutToolInput,
  CompleteMaintenanceInput,
  RegisterImplementInput,
  RegisterMachineInput,
  RegisterToolInput,
  ReportBreakdownInput,
  ReturnToolInput,
  UpdateImplementInput,
  UpdateMachineInput,
} from "@/lib/validation/fleet";
import type { CompleteOnboardingInput } from "@/lib/validation/hr";
import type { FarmerConfirmationInput, FuelEntryInput, JobMeasurementInput, MeterReadingInput } from "@/lib/validation/operations";
import type { AllocateScheduleInput, CreateOperatorInput, OperatorLeaveInput, RainRescheduleInput, ReorderQueueInput } from "@/lib/validation/orchestration";

type Ok = ServiceResult<{ saved: true }>;

async function db() {
  const org = await getOrgContext();
  const supabase = await createClient();
  return { orgId: org.organizationId, supabase };
}

function fail(message: string): Ok {
  return { ok: false, error: { code: "DB_ERROR", message } };
}

function saved(): Ok {
  revalidatePath("/", "layout");
  return { ok: true, data: { saved: true } };
}

function rpcMessage(error: { message: string }): string {
  const text = error.message;
  const known = text.split(":");
  return known.length > 1 ? known.slice(1).join(":").trim() : text;
}

export async function confirmBookingRecord(bookingId: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: booking, error } = await supabase
    .from("bookings")
    .select("id, status, booking_no, estimated_quantity, season, customers(display_name), villages(name), service_catalog_items(name)")
    .eq("id", bookingId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (error || !booking) return fail(error?.message ?? "Booking not found.");
  const row = booking as Record<string, unknown>;
  if (!["draft", "quoted"].includes(String(row.status))) {
    return fail(`Cannot confirm a booking that is ${String(row.status)}.`);
  }
  const customer = Array.isArray(row.customers) ? row.customers[0] : row.customers;
  const village = Array.isArray(row.villages) ? row.villages[0] : row.villages;
  const service = Array.isArray(row.service_catalog_items) ? row.service_catalog_items[0] : row.service_catalog_items;
  const message = buildHindiBookingConfirmation({
    farmerName: String((customer as { display_name?: string } | null)?.display_name ?? "किसान"),
    serviceName: String((service as { name?: string } | null)?.name ?? "सेवा"),
    villageName: String((village as { name?: string } | null)?.name ?? ""),
    acres: Number(row.estimated_quantity ?? 0),
    preferredDate: String(row.season ?? ""),
    bookingNo: String(row.booking_no),
    yardPhone: "9826010000",
  });
  const now = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("bookings")
    .update({ status: "confirmed", confirmed_at: now, hindi_confirmation_sent_at: now })
    .eq("id", bookingId)
    .eq("organization_id", orgId);
  if (updateError) return fail(updateError.message);
  await supabase.from("booking_confirmations").insert({
    organization_id: orgId,
    booking_id: bookingId,
    locale: "hi",
    channel: "whatsapp_manual",
    message_text: message,
  });
  await supabase.from("booking_status_history").insert({
    organization_id: orgId,
    booking_id: bookingId,
    from_status: row.status,
    to_status: "confirmed",
    reason: "Confirmed with Hindi message",
  });
  return saved();
}

export async function enqueueBookingRecord(bookingId: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: current } = await supabase
    .from("bookings")
    .select("status")
    .eq("id", bookingId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (!current || (current as { status: string }).status !== "confirmed") {
    return fail("Only a confirmed booking can enter the queue.");
  }
  const { data: queued } = await supabase
    .from("bookings")
    .select("queue_position")
    .eq("organization_id", orgId)
    .eq("status", "queued");
  const next = Math.max(0, ...((queued ?? []) as { queue_position: number | null }[]).map((r) => r.queue_position ?? 0)) + 1;
  const { error } = await supabase
    .from("bookings")
    .update({ status: "queued", queue_position: next, queue_entered_at: new Date().toISOString() })
    .eq("id", bookingId)
    .eq("organization_id", orgId);
  if (error) return fail(error.message);
  await supabase.from("booking_status_history").insert({
    organization_id: orgId,
    booking_id: bookingId,
    from_status: "confirmed",
    to_status: "queued",
    reason: `Fair queue position ${next}`,
  });
  return saved();
}

export async function reorderQueueRecord(input: ReorderQueueInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const reason = input.reason.trim();
  if (reason.length < 5) {
    return fail("Audit reason is mandatory (minimum 5 characters).");
  }
  const { data: queuedRows, error: listErr } = await supabase
    .from("bookings")
    .select("id, queue_position, queue_entered_at")
    .eq("organization_id", orgId)
    .eq("status", "queued")
    .order("queue_position", { ascending: true, nullsFirst: false })
    .order("queue_entered_at", { ascending: true, nullsFirst: false });
  if (listErr) return fail(listErr.message);

  const list = (queuedRows ?? []) as { id: string; queue_position: number | null; queue_entered_at: string | null }[];
  const targetIndex = list.findIndex((r) => r.id === input.bookingId);
  if (targetIndex === -1) return fail("Booking is not currently in the queue.");

  const [target] = list.splice(targetIndex, 1);
  const clampedIndex = Math.max(0, Math.min(Math.round(input.newPosition) - 1, list.length));
  list.splice(clampedIndex, 0, target);

  for (let i = 0; i < list.length; i++) {
    const desiredPos = i + 1;
    if (list[i].queue_position !== desiredPos) {
      const { error: updErr } = await supabase
        .from("bookings")
        .update({ queue_position: desiredPos })
        .eq("id", list[i].id)
        .eq("organization_id", orgId)
        .eq("status", "queued");
      if (updErr) return fail(updErr.message);
    }
  }

  await supabase.from("booking_status_history").insert({
    organization_id: orgId,
    booking_id: input.bookingId,
    from_status: "queued",
    to_status: "queued",
    reason: `Moved to #${clampedIndex + 1}: ${reason}`,
  });
  return saved();
}

export async function allocateScheduleRecord(input: AllocateScheduleInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase.rpc("allocate_booking_resources", {
    p_booking_id: input.bookingId,
    p_machine_id: input.machineId,
    p_implement_id: input.implementId ?? null,
    p_operator_id: input.operatorId ?? null,
    p_starts_at: input.startsAt,
    p_ends_at: input.endsAt,
    p_travel_buffer_minutes: input.travelBufferMinutes,
  });
  if (error) return fail(rpcMessage(error));

  const { data: existing } = await supabase
    .from("work_orders")
    .select("id, status")
    .eq("booking_id", input.bookingId)
    .eq("organization_id", orgId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!existing) {
    const workOrderNo = `WO-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const { error: woError } = await supabase.from("work_orders").insert({
      organization_id: orgId,
      work_order_no: workOrderNo,
      booking_id: input.bookingId,
      status: "assigned",
      assigned_operator_id: input.operatorId ?? null,
    });
    if (woError) return fail(woError.message);
  } else {
    const woRow = existing as { id: string; status: string };
    await supabase
      .from("work_orders")
      .update({
        assigned_operator_id: input.operatorId ?? null,
        ...(woRow.status === "cancelled" ? { status: "assigned" } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", woRow.id);
  }
  return saved();
}

export async function releaseReservationsRecord(bookingId: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: prev } = await supabase
    .from("bookings")
    .select("status")
    .eq("id", bookingId)
    .eq("organization_id", orgId)
    .maybeSingle();
  await supabase.from("booking_resources").delete().eq("booking_id", bookingId).eq("organization_id", orgId);
  const { error } = await supabase
    .from("bookings")
    .update({ status: "confirmed", scheduled_start: null, scheduled_end: null })
    .eq("id", bookingId)
    .eq("organization_id", orgId);
  if (error) return fail(error.message);
  await supabase
    .from("work_orders")
    .update({ assigned_operator_id: null, updated_at: new Date().toISOString() })
    .eq("booking_id", bookingId)
    .eq("organization_id", orgId)
    .not("status", "in", "(completed,cancelled)");
  await supabase.from("booking_status_history").insert({
    organization_id: orgId,
    booking_id: bookingId,
    from_status: (prev as { status: string } | null)?.status ?? "scheduled",
    to_status: "confirmed",
    reason: "Reservations released",
  });
  return saved();
}

export async function cancelBookingRecord(bookingId: string, reason = "Cancelled by staff"): Promise<Ok> {
  const { supabase } = await db();
  const { error } = await supabase.rpc("cancel_booking", {
    p_booking_id: bookingId,
    p_reason: reason,
  });
  if (error) return fail(rpcMessage(error));
  return saved();
}

export async function markNoShowRecord(bookingId: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: prev } = await supabase
    .from("bookings")
    .select("status")
    .eq("id", bookingId)
    .eq("organization_id", orgId)
    .maybeSingle();
  const prevStatus = (prev as { status: string } | null)?.status;
  if (!prevStatus) return fail("Booking not found.");
  if (prevStatus === "completed" || prevStatus === "cancelled") {
    return fail(`Cannot mark a ${prevStatus} booking as no-show.`);
  }
  await supabase.from("booking_resources").delete().eq("booking_id", bookingId).eq("organization_id", orgId);
  const { error } = await supabase
    .from("bookings")
    .update({ status: "no_show", scheduled_start: null, scheduled_end: null, queue_position: null })
    .eq("id", bookingId)
    .eq("organization_id", orgId);
  if (error) return fail(error.message);
  await supabase
    .from("work_orders")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("booking_id", bookingId)
    .eq("organization_id", orgId)
    .not("status", "in", "(completed,cancelled)");
  await supabase.from("booking_status_history").insert({
    organization_id: orgId,
    booking_id: bookingId,
    from_status: prevStatus,
    to_status: "no_show",
    reason: "Marked no-show by staff",
  });
  return saved();
}

export async function rescheduleForRainRecord(input: RainRescheduleInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  for (const bookingId of input.bookingIds) {
    const { data } = await supabase
      .from("bookings")
      .select("scheduled_start, scheduled_end, status")
      .eq("id", bookingId)
      .eq("organization_id", orgId)
      .maybeSingle();
    const row = data as { scheduled_start: string | null; scheduled_end: string | null; status: string } | null;
    if (!row?.scheduled_start || !row.scheduled_end) {
      return fail("Rain reschedule needs a booking that already has a schedule.");
    }
    const shift = input.shiftDays * 24 * 60 * 60 * 1000;
    const { error } = await supabase
      .from("bookings")
      .update({
        scheduled_start: new Date(new Date(row.scheduled_start).getTime() + shift).toISOString(),
        scheduled_end: new Date(new Date(row.scheduled_end).getTime() + shift).toISOString(),
        weather_note: input.weatherNote,
        status: "queued",
      })
      .eq("id", bookingId);
    if (error) return fail(error.message);
    await supabase.from("booking_resources").delete().eq("booking_id", bookingId);
    await supabase
      .from("work_orders")
      .update({ assigned_operator_id: null, updated_at: new Date().toISOString() })
      .eq("booking_id", bookingId)
      .eq("organization_id", orgId)
      .not("status", "in", "(completed,cancelled)");
    await supabase.from("booking_status_history").insert({
      organization_id: orgId,
      booking_id: bookingId,
      from_status: row.status,
      to_status: "queued",
      reason: input.weatherNote,
    });
  }
  return saved();
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function optionalUuid(value?: string | null): string | null {
  const v = value?.trim();
  return v && UUID_RE.test(v) ? v : null;
}

export async function addOperatorRecord(input: CreateOperatorInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase.from("operators").insert({
    organization_id: orgId,
    display_name: input.displayName,
    phone: input.phone,
    home_village_id: optionalUuid(input.homeVillageId),
    hourly_rate_inr: input.hourlyRateInr,
    skills: input.skills,
    is_active: true,
  });
  if (error) return fail(error.message);
  return saved();
}

export async function addOperatorLeaveRecord(input: OperatorLeaveInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase.from("operator_availability").insert({
    organization_id: orgId,
    operator_id: input.operatorId,
    unavailable_range: `[${input.startsAt},${input.endsAt})`,
    reason: input.reason,
  });
  if (error) return fail(error.message);
  return saved();
}

async function workOrderAsset(workOrderId: string, orgId: string) {
  const { supabase } = await db();
  const { data } = await supabase
    .from("work_orders")
    .select("booking_id, assigned_operator_id, status")
    .eq("id", workOrderId)
    .eq("organization_id", orgId)
    .maybeSingle();
  const row = data as { booking_id: string; assigned_operator_id: string | null; status: string } | null;
  if (!row) return null;
  const { data: resource } = await supabase
    .from("booking_resources")
    .select("asset_id")
    .eq("booking_id", row.booking_id)
    .eq("role", "primary")
    .maybeSingle();
  return {
    status: row.status,
    operatorId: row.assigned_operator_id,
    assetId: (resource as { asset_id: string } | null)?.asset_id ?? null,
    bookingId: row.booking_id,
  };
}

export async function startWorkOrderRecord(workOrderId: string, meterStart?: number): Promise<Ok> {
  const { orgId, supabase } = await db();
  const current = await workOrderAsset(workOrderId, orgId);
  if (!current) return fail("Work order not found.");
  if (!["assigned", "scheduled", "paused"].includes(current.status)) {
    return fail(`Cannot start a work order that is ${current.status}.`);
  }
  const wasPaused = current.status === "paused";
  const { error } = await supabase
    .from("work_orders")
    .update({
      status: "in_progress",
      ...(wasPaused ? {} : { started_at: new Date().toISOString() }),
    })
    .eq("id", workOrderId);
  if (error) return fail(error.message);
  await supabase.from("bookings").update({ status: "in_service" }).eq("id", current.bookingId);
  if (wasPaused) {
    await supabase.from("work_order_events").insert({
      organization_id: orgId,
      work_order_id: workOrderId,
      event_type: "resumed",
      payload: { reason: "resumed_from_pause" },
    });
  }
  if (!wasPaused && meterStart != null && current.assetId) {
    const { data: existingStart } = await supabase
      .from("meter_readings")
      .select("id")
      .eq("work_order_id", workOrderId)
      .eq("reading_type", "start")
      .limit(1)
      .maybeSingle();
    if (!existingStart) {
      await supabase.from("meter_readings").insert({
        organization_id: orgId,
        work_order_id: workOrderId,
        asset_id: current.assetId,
        reading_type: "start",
        engine_hours: meterStart,
      });
    }
  }
  return saved();
}

export async function pauseWorkOrderRecord(
  workOrderId: string,
  reason: string,
  details?: { description?: string; severity?: "low" | "medium" | "high" | "critical" },
): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase.from("work_orders").update({ status: "paused" }).eq("id", workOrderId).eq("organization_id", orgId);
  if (error) return fail(error.message);
  await supabase.from("work_order_events").insert({
    organization_id: orgId,
    work_order_id: workOrderId,
    event_type: "paused",
    payload: { reason, ...(details?.description ? { description: details.description } : {}) },
  });

  if (reason.toLowerCase().includes("breakdown")) {
    const adminClient = createAdminClient() ?? supabase;
    const { data: woRow } = await adminClient
      .from("work_orders")
      .select("work_order_no, booking_id")
      .eq("id", workOrderId)
      .eq("organization_id", orgId)
      .maybeSingle();
    const wo = woRow as { work_order_no?: string; booking_id?: string } | null;
    let assetId: string | null = null;
    if (wo?.booking_id) {
      const { data: resource } = await adminClient
        .from("booking_resources")
        .select("asset_id")
        .eq("booking_id", wo.booking_id)
        .eq("role", "primary")
        .limit(1)
        .maybeSingle();
      assetId = (resource as { asset_id?: string } | null)?.asset_id ?? null;
      if (!assetId) {
        const { data: bookingRow } = await adminClient
          .from("bookings")
          .select("asset_id")
          .eq("id", wo.booking_id)
          .maybeSingle();
        assetId = (bookingRow as { asset_id?: string } | null)?.asset_id ?? null;
      }
    }

    if (!assetId) {
      return fail("Work order paused, but no machine is linked to create a mechanic breakdown ticket.");
    }

    const woNo = wo?.work_order_no ?? workOrderId.slice(0, 8);
    const { data: existingOpen } = await adminClient
      .from("breakdown_incidents")
      .select("id")
      .eq("organization_id", orgId)
      .eq("asset_id", assetId)
      .eq("work_order_id", workOrderId)
      .is("resolved_at", null)
      .limit(1);

    const severity = details?.severity ?? "high";
    const note = details?.description?.trim();
    const description = note
      ? `${severity}: [${woNo}] ${note}`
      : `${severity}: Work order ${woNo} paused due to machine breakdown`;

    if (!existingOpen || existingOpen.length === 0) {
      const { error: bdErr } = await adminClient.from("breakdown_incidents").insert({
        organization_id: orgId,
        asset_id: assetId,
        work_order_id: workOrderId,
        description,
        mechanic_notified_at: new Date().toISOString(),
      });
      if (bdErr) return fail(`Paused, but could not create breakdown ticket: ${bdErr.message}`);
    }

    const { error: assetErr } = await adminClient
      .from("assets")
      .update({ status: "breakdown" })
      .eq("id", assetId)
      .eq("organization_id", orgId);
    if (assetErr) return fail(`Paused, but could not update machine status: ${assetErr.message}`);

    await adminClient.from("notifications").insert({
      organization_id: orgId,
      channel: "in_app",
      title: `Breakdown reported (${woNo})`,
      body: description,
    });
  }

  return saved();
}

export async function recordMeterRecord(input: MeterReadingInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const current = await workOrderAsset(input.workOrderId, orgId);
  if (!current?.assetId) return fail("Assign a machine before recording the meter.");

  if (input.readingType === "end") {
    const { data: startRow } = await supabase
      .from("meter_readings")
      .select("engine_hours")
      .eq("work_order_id", input.workOrderId)
      .eq("reading_type", "start")
      .order("captured_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const startHours = (startRow as { engine_hours: number } | null)?.engine_hours;
    if (startHours != null && input.engineHours < Number(startHours)) {
      return fail(`End reading (${input.engineHours} h) cannot be less than start (${startHours} h).`);
    }
  }

  const { error } = await supabase.from("meter_readings").insert({
    organization_id: orgId,
    work_order_id: input.workOrderId,
    asset_id: current.assetId,
    reading_type: input.readingType,
    engine_hours: input.engineHours,
  });
  if (error) return fail(error.message);

  await supabase.from("work_order_events").insert({
    organization_id: orgId,
    work_order_id: input.workOrderId,
    event_type: input.readingType === "start" ? "meter_start" : "meter_end",
    payload: { engine_hours: input.engineHours },
  });

  if (input.readingType === "end") {
    await supabase.from("assets").update({ engine_hours: input.engineHours }).eq("id", current.assetId);
  }
  return saved();
}

export async function recordMeasurementRecord(input: JobMeasurementInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase.from("field_measurements").insert({
    organization_id: orgId,
    work_order_id: input.workOrderId,
    area_acres: input.areaAcres,
    idle_minutes: input.idleMinutes,
    farmer_claimed_acres: input.farmerClaimedAcres ?? null,
    operator_measured_acres: input.areaAcres,
    is_disputed: input.isDisputed,
  });
  if (error) return fail(error.message);
  if (input.isDisputed) {
    await supabase.from("work_orders").update({ status: "disputed", disputed_reason: input.notes ?? "Acreage disputed" }).eq("id", input.workOrderId);
  }
  return saved();
}

export async function resolveDisputeRecord(workOrderId: string, agreedAcres: number): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase
    .from("field_measurements")
    .update({ area_acres: agreedAcres, is_disputed: false, operator_measured_acres: agreedAcres })
    .eq("work_order_id", workOrderId)
    .eq("organization_id", orgId);
  if (error) return fail(error.message);
  await supabase.from("work_orders").update({ status: "in_progress", disputed_reason: null }).eq("id", workOrderId);
  return saved();
}

export async function recordFuelRecord(input: FuelEntryInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const current = await workOrderAsset(input.workOrderId, orgId);
  if (!current?.assetId) return fail("Assign a machine before logging fuel.");
  const cost = Math.round(input.liters * input.ratePerLiterInr * 100) / 100;
  const { error } = await supabase.from("fuel_transactions").insert({
    organization_id: orgId,
    asset_id: current.assetId,
    work_order_id: input.workOrderId,
    liters: input.liters,
    cost_inr: cost,
  });
  if (error) return fail(error.message);
  await supabase.from("operational_expenses").insert({
    organization_id: orgId,
    category: "fuel",
    amount_inr: cost,
    asset_id: current.assetId,
    work_order_id: input.workOrderId,
    notes: `${input.liters} L`,
  });
  return saved();
}

export async function deleteFuelRecord(fuelEntryId: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: existing, error: fetchError } = await supabase
    .from("fuel_transactions")
    .select("id, asset_id, work_order_id, liters, cost_inr")
    .eq("id", fuelEntryId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (fetchError) return fail(fetchError.message);
  if (!existing) return fail("Fuel log entry not found.");

  const row = existing as {
    id: string;
    asset_id: string | null;
    work_order_id: string | null;
    liters: number;
    cost_inr: number;
  };

  const { error } = await supabase
    .from("fuel_transactions")
    .delete()
    .eq("id", fuelEntryId)
    .eq("organization_id", orgId);
  if (error) return fail(error.message);

  // Best-effort cleanup of the matching fuel expense row created by recordFuelRecord
  let expenseQuery = supabase
    .from("operational_expenses")
    .select("id")
    .eq("organization_id", orgId)
    .eq("category", "fuel")
    .eq("amount_inr", row.cost_inr)
    .eq("notes", `${row.liters} L`)
    .order("incurred_at", { ascending: false })
    .limit(1);
  expenseQuery = row.asset_id
    ? expenseQuery.eq("asset_id", row.asset_id)
    : expenseQuery.is("asset_id", null);
  expenseQuery = row.work_order_id
    ? expenseQuery.eq("work_order_id", row.work_order_id)
    : expenseQuery.is("work_order_id", null);
  const { data: matchingExpense } = await expenseQuery.maybeSingle();
  if (matchingExpense) {
    await supabase
      .from("operational_expenses")
      .delete()
      .eq("id", (matchingExpense as { id: string }).id)
      .eq("organization_id", orgId);
  }

  return saved();
}

export async function confirmFarmerRecord(input: FarmerConfirmationInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: wo } = await supabase.from("work_orders").select("booking_id").eq("id", input.workOrderId).maybeSingle();
  const bookingId = (wo as { booking_id: string } | null)?.booking_id;
  const { data: booking } = bookingId
    ? await supabase.from("bookings").select("customer_id").eq("id", bookingId).maybeSingle()
    : { data: null };
  const { error } = await supabase.from("farmer_confirmations").insert({
    organization_id: orgId,
    work_order_id: input.workOrderId,
    confirmed_by_customer_id: (booking as { customer_id: string } | null)?.customer_id ?? null,
    farmer_name: input.farmerName,
    method: input.method,
    otp_verified: input.otpVerified,
  });
  if (error) return fail(error.message);
  return saved();
}

export async function completeWorkOrderRecord(workOrderId: string, operatorHours?: number): Promise<Ok> {
  if (operatorHours != null && (!Number.isFinite(operatorHours) || operatorHours < 0)) {
    return fail("Operator hours must be 0 or greater.");
  }
  const { orgId, supabase } = await db();
  const { data: wo, error } = await supabase
    .from("work_orders")
    .select(
      "id, status, booking_id, assigned_operator_id, work_order_no, bookings(customer_id, asset_id, agreed_rate_inr, pricing_unit, season, service_catalog_items(name, default_rate_inr))",
    )
    .eq("id", workOrderId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (error || !wo) return fail(error?.message ?? "Work order not found.");
  const row = wo as Record<string, unknown>;
  if (row.status === "disputed") return fail("Resolve the acreage dispute before completing the job.");
  const { data: confirmation } = await supabase
    .from("farmer_confirmations")
    .select("id")
    .eq("work_order_id", workOrderId)
    .order("confirmed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!confirmation) return fail("Farmer confirmation is required before completion.");
  const { data: measure } = await supabase
    .from("field_measurements")
    .select("area_acres, is_disputed")
    .eq("work_order_id", workOrderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const measurement = measure as { area_acres: number; is_disputed: boolean } | null;
  if (!measurement) return fail("Record the acres worked before completing the job.");
  if (measurement.is_disputed) return fail("Resolve the acreage dispute before completing the job.");

  const { error: updateError } = await supabase
    .from("work_orders")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", workOrderId);
  if (updateError) return fail(updateError.message);
  await supabase.from("bookings").update({ status: "completed" }).eq("id", row.booking_id as string);

  const { data: meters } = await supabase
    .from("meter_readings")
    .select("asset_id, reading_type, engine_hours")
    .eq("work_order_id", workOrderId)
    .order("captured_at", { ascending: false });
  const meterList = (meters ?? []) as { asset_id: string | null; reading_type: string; engine_hours: number }[];
  const startMeter = meterList.find((m) => m.reading_type === "start");
  const endMeter = meterList.find((m) => m.reading_type === "end");
  const engineHoursDelta =
    startMeter && endMeter ? Math.max(Number(endMeter.engine_hours) - Number(startMeter.engine_hours), 0.5) : 1;

  if (endMeter?.asset_id) {
    await supabase
      .from("assets")
      .update({ engine_hours: Number(endMeter.engine_hours) })
      .eq("id", endMeter.asset_id);
  }

  const booking = (Array.isArray(row.bookings) ? row.bookings[0] : row.bookings) as {
    customer_id: string;
    asset_id: string | null;
    agreed_rate_inr: number;
    pricing_unit: string;
    season: string;
    service_catalog_items:
    | { name: string; default_rate_inr?: number | null }
    | { name: string; default_rate_inr?: number | null }[]
    | null;
  } | null;
  if (booking) {
    const service = Array.isArray(booking.service_catalog_items)
      ? booking.service_catalog_items[0]
      : booking.service_catalog_items;
    let pricingUnit = booking.pricing_unit;
    let rate = Number(booking.agreed_rate_inr ?? 0);
    if (rate <= 0 && Number(service?.default_rate_inr ?? 0) > 0) {
      rate = Number(service?.default_rate_inr);
    }
    const assetIdForRate = endMeter?.asset_id ?? startMeter?.asset_id ?? booking.asset_id;
    if (rate <= 0 && assetIdForRate) {
      const { data: assetRow } = await supabase
        .from("assets")
        .select("mobile_list_rate_inr, daily_rate_inr, mobile_pricing_unit")
        .eq("id", assetIdForRate)
        .maybeSingle();
      const asset = assetRow as {
        mobile_list_rate_inr: number | null;
        daily_rate_inr: number | null;
        mobile_pricing_unit: string | null;
      } | null;
      const fallbackRate = Number(asset?.mobile_list_rate_inr ?? asset?.daily_rate_inr ?? 0);
      if (fallbackRate > 0) {
        rate = fallbackRate;
        if (!pricingUnit && asset?.mobile_pricing_unit) {
          pricingUnit = asset.mobile_pricing_unit;
        }
      }
    }
    const qty =
      pricingUnit === "hour"
        ? engineHoursDelta
        : pricingUnit === "fixed"
          ? 1
          : pricingUnit === "day"
            ? Math.max(Math.ceil(engineHoursDelta / 8), 1)
            : Number(measurement.area_acres);
    const total = Math.round(qty * rate * 100) / 100;
    const invoiceNo = `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const { data: invoice, error: invoiceError } = await supabase
      .from("invoices")
      .insert({
        organization_id: orgId,
        invoice_no: invoiceNo,
        customer_id: booking.customer_id,
        booking_id: row.booking_id as string,
        status: "draft",
        season: booking.season,
        subtotal_inr: total,
        tax_inr: 0,
        total_inr: total,
        gst_zero_rated: true,
      })
      .select("id")
      .single();
    if (!invoiceError && invoice) {
      await supabase.from("invoice_items").insert({
        organization_id: orgId,
        invoice_id: (invoice as { id: string }).id,
        description: service?.name ?? "Agricultural service",
        quantity: qty,
        unit: pricingUnit,
        unit_price_inr: rate,
        line_total_inr: total,
        tax_rate_pct: 0,
        work_order_id: workOrderId,
      });
    }
  }

  if (row.assigned_operator_id) {
    const { data: operator } = await supabase
      .from("operators")
      .select("hourly_rate_inr")
      .eq("id", row.assigned_operator_id as string)
      .maybeSingle();
    const rate = Number((operator as { hourly_rate_inr: number } | null)?.hourly_rate_inr ?? 0);
    const effectiveOperatorHours =
      operatorHours != null && Number.isFinite(operatorHours) && operatorHours >= 0
        ? Math.round(operatorHours * 100) / 100
        : engineHoursDelta;
    await supabase.from("operator_time_entries").insert({
      organization_id: orgId,
      operator_id: row.assigned_operator_id,
      work_order_id: workOrderId,
      hours: effectiveOperatorHours,
      rate_inr: rate,
      total_inr: Math.round(effectiveOperatorHours * rate * 100) / 100,
      status: "pending",
    });
  }
  return saved();
}

export async function markFollowUpRecord(followUpId: string): Promise<Ok> {
  const { supabase } = await db();
  const { error } = await supabase.from("straw_reaper_followups").update({ status: "booked" }).eq("id", followUpId);
  if (error) return fail(error.message);
  return saved();
}

export async function registerMachineRecord(input: RegisterMachineInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const kind = input.category === "tractor" ? "tractor" : "harvester";
  const name = input.category === "straw_reaper" ? `${input.name} straw reaper` : input.name;
  let imageUrl = input.imageUrl ?? null;
  let imageDataUrl: string | null = null;
  if (!imageUrl && input.imageDataUrl) {
    const uploaded = await uploadImageDataUrl({
      supabase,
      bucket: "asset-images",
      folder: `${orgId}/machines`,
      fileName: crypto.randomUUID(),
      value: input.imageDataUrl,
    });
    if (uploaded.publicUrl) {
      imageUrl = uploaded.publicUrl;
    } else {
      imageDataUrl = input.imageDataUrl;
    }
  }
  const { data: created, error } = await supabase
    .from("assets")
    .insert({
      organization_id: orgId,
      kind,
      name,
      category: input.category,
      registration_no: input.registrationNo,
      make_model: input.makeModel,
      year_of_purchase: input.yearOfPurchase,
      status: input.status,
      engine_hours: input.engineHours,
      service_interval_hours: input.serviceIntervalHours,
      last_service_engine_hours: input.engineHours,
      mobile_list_rate_inr: input.listRateInr,
      mobile_pricing_unit: input.pricingUnit,
      daily_rate_inr: input.pricingUnit === "day" ? input.listRateInr : null,
      image_url: imageUrl,
      image_data_url: imageDataUrl,
      show_on_mobile: true,
    })
    .select("id")
    .single();
  if (error || !created) return fail(error?.message ?? "Failed to register machine.");
  if (input.serviceIntervalHours > 0) {
    await supabase.from("maintenance_schedules").insert({
      organization_id: orgId,
      asset_id: (created as { id: string }).id,
      task_name: `${input.serviceIntervalHours}-hr Periodic Engine Service`,
      interval_engine_hours: input.serviceIntervalHours,
      last_service_engine_hours: input.engineHours,
      is_active: true,
    });
  }
  return saved();
}

export async function updateMachineRecord(input: UpdateMachineInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const kind = input.category === "tractor" ? "tractor" : "harvester";
  const trimmedImageUrl = input.imageUrl?.trim() ?? "";

  const updatePayload: Record<string, unknown> = {
    kind,
    name: input.name,
    category: input.category,
    registration_no: input.registrationNo,
    make_model: input.makeModel,
    year_of_purchase: input.yearOfPurchase,
    status: input.status,
    engine_hours: input.engineHours,
    service_interval_hours: input.serviceIntervalHours,
    mobile_list_rate_inr: input.listRateInr,
    mobile_pricing_unit: input.pricingUnit,
    ...(input.pricingUnit === "day" ? { daily_rate_inr: input.listRateInr } : {}),
    updated_at: new Date().toISOString(),
  };

  if (input.imageUrl !== undefined) {
    updatePayload.image_url = trimmedImageUrl.length > 0 ? trimmedImageUrl : null;
    if (trimmedImageUrl.length > 0) {
      updatePayload.image_data_url = null;
    }
  }

  const { error } = await supabase
    .from("assets")
    .update(updatePayload)
    .eq("id", input.machineId)
    .eq("organization_id", orgId);

  if (error) return fail(error.message);

  if (input.serviceIntervalHours > 0) {
    await supabase
      .from("maintenance_schedules")
      .update({
        interval_engine_hours: input.serviceIntervalHours,
        task_name: `${input.serviceIntervalHours}-hr Periodic Engine Service`,
      })
      .eq("asset_id", input.machineId)
      .eq("organization_id", orgId)
      .eq("is_active", true);
  }

  return saved();
}

export async function registerImplementRecord(input: RegisterImplementInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: created, error } = await supabase
    .from("assets")
    .insert({
      organization_id: orgId,
      kind: "implement",
      category: input.category,
      name: input.name,
      registration_no: input.registrationNo,
      make_model: input.makeModel,
      status: input.status,
      show_on_mobile: false,
    })
    .select("id")
    .single();
  if (error || !created) return fail(error?.message ?? "Failed to add implement.");

  // Automatically pair new seed_drill implements with existing tractors for immediate scheduling
  if (input.category === "seed_drill") {
    const { data: tractors } = await supabase
      .from("assets")
      .select("id")
      .eq("organization_id", orgId)
      .eq("kind", "tractor");
    const pairs = ((tractors ?? []) as { id: string }[]).map((t) => ({
      organization_id: orgId,
      tractor_asset_id: t.id,
      implement_asset_id: (created as { id: string }).id,
    }));
    if (pairs.length > 0) {
      await supabase
        .from("asset_compatibility")
        .upsert(pairs, { onConflict: "tractor_asset_id,implement_asset_id", ignoreDuplicates: true });
    }
  }
  return saved();
}

export async function updateImplementRecord(input: UpdateImplementInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase
    .from("assets")
    .update({
      category: input.category,
      name: input.name,
      registration_no: input.registrationNo,
      make_model: input.makeModel,
      status: input.status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.implementId)
    .eq("organization_id", orgId)
    .eq("kind", "implement");
  if (error) return fail(error.message);
  return saved();
}

export async function registerToolRecord(input: RegisterToolInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  let imageUrl = input.imageUrl ?? null;
  let imageDataUrl: string | null = null;
  if (!imageUrl && input.imageDataUrl) {
    const uploaded = await uploadImageDataUrl({
      supabase,
      bucket: "asset-images",
      folder: `${orgId}/tools`,
      fileName: crypto.randomUUID(),
      value: input.imageDataUrl,
    });
    if (uploaded.publicUrl) {
      imageUrl = uploaded.publicUrl;
    } else {
      imageDataUrl = input.imageDataUrl;
    }
  }
  const { error } = await supabase.from("assets").insert({
    organization_id: orgId,
    kind: "tool",
    sku: input.sku,
    name: input.name,
    category: input.category,
    status: "available",
    qty_total: input.qtyTotal,
    qty_available: input.qtyTotal,
    daily_rate_inr: input.dailyRateInr,
    deposit_inr: input.defaultDepositInr,
    image_url: imageUrl,
    image_data_url: imageDataUrl,
    show_on_mobile: true,
    mobile_list_rate_inr: input.dailyRateInr,
    mobile_pricing_unit: "day",
  });
  if (error) {
    if (error.code === "23505") return fail("That SKU is already in use.");
    return fail(error.message);
  }
  return saved();
}

export async function updateHourMeterRecord(machineId: string, hours: number): Promise<Ok> {
  const { supabase } = await db();
  const { error } = await supabase.from("assets").update({ engine_hours: hours }).eq("id", machineId);
  if (error) return fail(error.message);
  return saved();
}

export async function toggleCompatibilityRecord(machineId: string, implementId: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: machine } = await supabase
    .from("assets")
    .select("kind, name")
    .eq("id", machineId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (!machine) return fail("Machine not found.");
  if ((machine as { kind: string }).kind !== "tractor") {
    return fail(`Only tractors can be paired with implements (${(machine as { name: string }).name} is ${(machine as { kind: string }).kind}).`);
  }
  const { data } = await supabase
    .from("asset_compatibility")
    .select("id")
    .eq("organization_id", orgId)
    .eq("tractor_asset_id", machineId)
    .eq("implement_asset_id", implementId)
    .maybeSingle();
  if (data) {
    const { error } = await supabase
      .from("asset_compatibility")
      .delete()
      .eq("id", (data as { id: string }).id)
      .eq("organization_id", orgId);
    if (error) return fail(error.message);
    return saved();
  }
  const { error } = await supabase.from("asset_compatibility").insert({
    organization_id: orgId,
    tractor_asset_id: machineId,
    implement_asset_id: implementId,
  });
  if (error) return fail(error.message);
  return saved();
}

export async function checkoutToolRecord(input: CheckoutToolInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: tool } = await supabase
    .from("assets")
    .select("status, qty_total, qty_available, deposit_inr, daily_rate_inr, mobile_list_rate_inr")
    .eq("id", input.toolId)
    .maybeSingle();
  const asset = tool as {
    status: string;
    qty_total: number | null;
    qty_available: number | null;
    deposit_inr: number | null;
    daily_rate_inr: number | null;
    mobile_list_rate_inr: number | null;
  } | null;
  if (!asset) return fail("That tool was not found.");
  const qtyTotal = Math.max(1, Number(asset.qty_total ?? 1));
  const { count: activeCount } = await supabase
    .from("tool_rentals")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId)
    .eq("asset_id", input.toolId)
    .in("status", ["checked_out", "overdue", "reserved"]);
  const currentlyAvailable = Math.max(0, qtyTotal - (activeCount ?? 0));
  if (currentlyAvailable <= 0) return fail("That tool is not available (all units are rented out).");
  const startIso = input.checkedOutAt ? new Date(input.checkedOutAt).toISOString() : new Date().toISOString();
  const dueIso = new Date(input.dueBackAt).toISOString();
  if (dueIso <= startIso) return fail("End date must be after start date.");
  const dailyRate = Number(asset.daily_rate_inr ?? asset.mobile_list_rate_inr ?? 0);
  const { data: rental, error } = await supabase
    .from("tool_rentals")
    .insert({
      organization_id: orgId,
      asset_id: input.toolId,
      customer_id: input.customerId,
      status: "checked_out",
      daily_rate_inr: dailyRate,
      deposit_inr: input.depositInr,
      checked_out_at: startIso,
      due_back_at: dueIso,
    })
    .select("id")
    .single();
  if (error || !rental) return fail(error?.message ?? "Checkout failed.");
  const nextAvailable = Math.max(0, currentlyAvailable - 1);
  await supabase
    .from("assets")
    .update({
      qty_available: nextAvailable,
      status: nextAvailable === 0 ? "allocated" : "available",
    })
    .eq("id", input.toolId);
  await supabase.from("deposits").insert({
    organization_id: orgId,
    tool_rental_id: (rental as { id: string }).id,
    amount_inr: input.depositInr,
    status: "held",
  });
  const rentalId = (rental as { id: string }).id;
  let checkoutPhotoUrl: string | null = null;
  if (input.photoDataUrl) {
    const uploaded = await uploadImageDataUrl({
      supabase,
      bucket: "asset-images",
      folder: `${orgId}/tool-condition`,
      fileName: `${rentalId}-checkout`,
      value: input.photoDataUrl,
    });
    checkoutPhotoUrl = uploaded.publicUrl ?? input.photoDataUrl;
  }
  await supabase.from("tool_condition_records").insert({
    organization_id: orgId,
    tool_rental_id: rentalId,
    phase: "checkout",
    condition_grade: input.conditionGrade,
    condition_notes: input.notes || input.conditionGrade,
    photo_url: checkoutPhotoUrl,
  });
  return saved();
}

export async function approveReservedToolRecord(
  rentalId: string,
  details?: { conditionGrade?: string; notes?: string; photoDataUrl?: string },
): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: rental, error: fetchErr } = await supabase
    .from("tool_rentals")
    .select("id, asset_id, deposit_inr, status")
    .eq("id", rentalId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (fetchErr) return fail(fetchErr.message);
  if (!rental) return fail("Tool rental request not found.");
  const row = rental as { id: string; asset_id: string; deposit_inr: number; status: string };
  if (row.status !== "reserved") {
    return fail(`Cannot check out a rental that is already ${row.status}.`);
  }

  const { error } = await supabase
    .from("tool_rentals")
    .update({ status: "checked_out", checked_out_at: new Date().toISOString() })
    .eq("id", row.id)
    .eq("organization_id", orgId);
  if (error) return fail(error.message);

  const { data: existingDeposit } = await supabase
    .from("deposits")
    .select("id")
    .eq("tool_rental_id", row.id)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (!existingDeposit && Number(row.deposit_inr ?? 0) > 0) {
    await supabase.from("deposits").insert({
      organization_id: orgId,
      tool_rental_id: row.id,
      amount_inr: Number(row.deposit_inr),
      status: "held",
    });
  }

  let checkoutPhotoUrl: string | null = null;
  if (details?.photoDataUrl) {
    const uploaded = await uploadImageDataUrl({
      supabase,
      bucket: "asset-images",
      folder: `${orgId}/tool-condition`,
      fileName: `${row.id}-checkout`,
      value: details.photoDataUrl,
    });
    checkoutPhotoUrl = uploaded.publicUrl ?? details.photoDataUrl;
  }

  const { data: existingCond } = await supabase
    .from("tool_condition_records")
    .select("id")
    .eq("tool_rental_id", row.id)
    .eq("phase", "checkout")
    .limit(1)
    .maybeSingle();
  if (!existingCond) {
    await supabase.from("tool_condition_records").insert({
      organization_id: orgId,
      tool_rental_id: row.id,
      phase: "checkout",
      condition_grade: details?.conditionGrade ?? "good",
      condition_notes: details?.notes?.trim() || "Approved from mobile reservation",
      photo_url: checkoutPhotoUrl,
    });
  } else if (checkoutPhotoUrl || details?.notes || details?.conditionGrade) {
    await supabase
      .from("tool_condition_records")
      .update({
        ...(details?.conditionGrade ? { condition_grade: details.conditionGrade } : {}),
        ...(details?.notes?.trim() ? { condition_notes: details.notes.trim() } : {}),
        ...(checkoutPhotoUrl ? { photo_url: checkoutPhotoUrl } : {}),
      })
      .eq("id", (existingCond as { id: string }).id);
  }

  return saved();
}

export async function cancelToolRentalRecord(rentalId: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: rental, error: fetchErr } = await supabase
    .from("tool_rentals")
    .select("id, asset_id, status")
    .eq("id", rentalId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (fetchErr) return fail(fetchErr.message);
  if (!rental) return fail("Tool rental not found.");
  const row = rental as { id: string; asset_id: string; status: string };
  if (row.status === "returned" || row.status === "cancelled") {
    return fail(`Cannot cancel a rental that is already ${row.status}.`);
  }

  const { error } = await supabase
    .from("tool_rentals")
    .update({ status: "cancelled" })
    .eq("id", row.id)
    .eq("organization_id", orgId);
  if (error) return fail(error.message);

  const { data: assetMeta } = await supabase
    .from("assets")
    .select("qty_total")
    .eq("id", row.asset_id)
    .maybeSingle();
  const qtyTotal = Math.max(1, Number((assetMeta as { qty_total?: number } | null)?.qty_total ?? 1));
  const { count: remainingActive } = await supabase
    .from("tool_rentals")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId)
    .eq("asset_id", row.asset_id)
    .in("status", ["checked_out", "overdue", "reserved"]);
  const nextAvailable = Math.max(0, Math.min(qtyTotal, qtyTotal - (remainingActive ?? 0)));
  await supabase
    .from("assets")
    .update({
      qty_available: nextAvailable,
      status: nextAvailable === 0 ? "allocated" : "available",
    })
    .eq("id", row.asset_id);

  return saved();
}

export async function returnToolRecord(input: ReturnToolInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: rental } = await supabase
    .from("tool_rentals")
    .select("id, asset_id, customer_id, daily_rate_inr, deposit_inr, checked_out_at, due_back_at")
    .eq("id", input.toolRentalId)
    .maybeSingle();
  const row = rental as {
    id: string;
    asset_id: string;
    customer_id: string;
    daily_rate_inr: number;
    deposit_inr: number;
    checked_out_at: string | null;
    due_back_at: string | null;
  } | null;
  if (!row) return fail("Rental not found.");
  const deduction = input.manualDeductionInr;
  const returnedAtIso = new Date().toISOString();
  const { error } = await supabase
    .from("tool_rentals")
    .update({ status: "returned", returned_at: returnedAtIso })
    .eq("id", row.id);
  if (error) return fail(error.message);
  const { data: assetMeta } = await supabase
    .from("assets")
    .select("name, qty_total")
    .eq("id", row.asset_id)
    .maybeSingle();
  const assetInfo = assetMeta as { name: string | null; qty_total: number | null } | null;
  const qtyTotal = Math.max(1, Number(assetInfo?.qty_total ?? 1));
  const { count: remainingActive } = await supabase
    .from("tool_rentals")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId)
    .eq("asset_id", row.asset_id)
    .in("status", ["checked_out", "overdue", "reserved"]);
  const nextAvailable = Math.max(0, Math.min(qtyTotal, qtyTotal - (remainingActive ?? 0)));
  await supabase
    .from("assets")
    .update({
      qty_available: nextAvailable,
      status: nextAvailable === 0 ? "allocated" : "available",
    })
    .eq("id", row.asset_id);
  let returnPhotoUrl: string | null = null;
  if (input.photoDataUrl) {
    const uploaded = await uploadImageDataUrl({
      supabase,
      bucket: "asset-images",
      folder: `${orgId}/tool-condition`,
      fileName: `${row.id}-return`,
      value: input.photoDataUrl,
    });
    returnPhotoUrl = uploaded.publicUrl ?? input.photoDataUrl;
  }
  await supabase.from("tool_condition_records").insert({
    organization_id: orgId,
    tool_rental_id: row.id,
    phase: "return",
    condition_grade: input.conditionGrade,
    damage_codes: input.damageCodes,
    condition_notes: input.notes || input.conditionGrade,
    damage_deduction_inr: deduction,
    photo_url: returnPhotoUrl,
  });
  const startMs = row.checked_out_at ? new Date(row.checked_out_at).getTime() : Date.now();
  const endMs = new Date(returnedAtIso).getTime();
  const rentalDays = Math.max(1, Math.round(Math.max(0, endMs - startMs) / (24 * 60 * 60 * 1000)));
  const dailyRate = Number(row.daily_rate_inr ?? 0);
  if (dailyRate > 0) {
    const rentalTotal = Math.round(rentalDays * dailyRate * 100) / 100;
    const invoiceNo = `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const { data: createdInv } = await supabase
      .from("invoices")
      .insert({
        organization_id: orgId,
        invoice_no: invoiceNo,
        customer_id: row.customer_id,
        status: "draft",
        subtotal_inr: rentalTotal,
        tax_inr: 0,
        total_inr: rentalTotal,
        gst_zero_rated: true,
      })
      .select("id")
      .single();
    if (createdInv) {
      await supabase.from("invoice_items").insert({
        organization_id: orgId,
        invoice_id: (createdInv as { id: string }).id,
        asset_id: row.asset_id,
        description: `${assetInfo?.name ?? "Tool"} rental (${rentalDays} day${rentalDays === 1 ? "" : "s"})`,
        quantity: rentalDays,
        unit: "day",
        unit_price_inr: dailyRate,
        line_total_inr: rentalTotal,
        tax_rate_pct: 0,
      });
    }
  }
  const refund = Math.max(0, Number(row.deposit_inr) - deduction);
  const { data: deposit } = await supabase.from("deposits").select("id").eq("tool_rental_id", row.id).maybeSingle();
  if (deposit) {
    await supabase
      .from("deposits")
      .update({ status: refund <= 0 ? "forfeited" : deduction > 0 ? "partially_refunded" : "refunded" })
      .eq("id", (deposit as { id: string }).id);
    if (refund > 0) {
      await supabase.from("refunds").insert({
        organization_id: orgId,
        deposit_id: (deposit as { id: string }).id,
        amount_inr: refund,
      });
    }
  }
  return saved();
}

export async function runOverdueCheckRecord(): Promise<ServiceResult<{ markedCount: number }>> {
  const { orgId, supabase } = await db();
  const now = new Date().toISOString();
  const { data } = await supabase
    .from("tool_rentals")
    .select("id")
    .eq("organization_id", orgId)
    .eq("status", "checked_out")
    .lt("due_back_at", now);
  const ids = ((data ?? []) as { id: string }[]).map((r) => r.id);
  if (ids.length === 0) return { ok: true, data: { markedCount: 0 } };
  const { error } = await supabase.from("tool_rentals").update({ status: "overdue" }).in("id", ids);
  if (error) return { ok: false, error: { code: "DB_ERROR", message: error.message } };
  revalidatePath("/", "layout");
  return { ok: true, data: { markedCount: ids.length } };
}

export async function completeMaintenanceRecord(input: CompleteMaintenanceInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  let assetId: string;
  let taskName: string;
  let scheduleId: string | null = null;

  if (input.scheduleId.startsWith("asset-service:")) {
    assetId = input.scheduleId.slice("asset-service:".length);
    const { data: assetMeta } = await supabase
      .from("assets")
      .select("service_interval_hours")
      .eq("id", assetId)
      .eq("organization_id", orgId)
      .maybeSingle();
    if (!assetMeta) return fail("Machine not found.");
    const interval = Number((assetMeta as { service_interval_hours: number | null }).service_interval_hours ?? 250);
    taskName = `${interval}-hr Periodic Engine Service`;
  } else {
    const { data: schedule } = await supabase
      .from("maintenance_schedules")
      .select("id, asset_id, task_name")
      .eq("id", input.scheduleId)
      .eq("organization_id", orgId)
      .maybeSingle();
    const row = schedule as { id: string; asset_id: string; task_name: string } | null;
    if (!row) return fail("Maintenance schedule not found.");
    assetId = row.asset_id;
    taskName = row.task_name;
    scheduleId = row.id;
  }

  const { data: asset } = await supabase
    .from("assets")
    .select("engine_hours")
    .eq("id", assetId)
    .eq("organization_id", orgId)
    .maybeSingle();
  const hours = Number((asset as { engine_hours: number } | null)?.engine_hours ?? 0);

  const { error } = await supabase.from("maintenance_records").insert({
    organization_id: orgId,
    asset_id: assetId,
    schedule_id: scheduleId,
    engine_hours_at_service: hours,
    cost_inr: input.costInr,
    notes: input.notes || taskName,
  });
  if (error) return fail(error.message);

  if (scheduleId) {
    await supabase
      .from("maintenance_schedules")
      .update({ last_service_engine_hours: hours })
      .eq("id", scheduleId)
      .eq("organization_id", orgId);
  }
  if (input.costInr > 0) {
    await supabase.from("operational_expenses").insert({
      organization_id: orgId,
      category: "repair",
      asset_id: assetId,
      amount_inr: input.costInr,
      notes: input.notes || taskName,
    });
  }
  const { data: openBreakdowns } = await supabase
    .from("breakdown_incidents")
    .select("id")
    .eq("asset_id", assetId)
    .is("resolved_at", null);
  const nextStatus = openBreakdowns && openBreakdowns.length > 0 ? "breakdown" : "available";
  await supabase
    .from("assets")
    .update({ status: nextStatus, last_service_engine_hours: hours })
    .eq("id", assetId)
    .eq("organization_id", orgId);
  return saved();
}

export async function reportBreakdownRecord(input: ReportBreakdownInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase.from("breakdown_incidents").insert({
    organization_id: orgId,
    asset_id: input.machineId,
    description: `${input.severity}: ${input.description}`,
    mechanic_notified_at: new Date().toISOString(),
  });
  if (error) return fail(error.message);
  await supabase.from("assets").update({ status: "breakdown" }).eq("id", input.machineId);
  await supabase.from("notifications").insert({
    organization_id: orgId,
    channel: "in_app",
    title: "Breakdown reported",
    body: input.description,
  });
  return saved();
}

export async function resolveBreakdownRecord(incidentId: string): Promise<Ok> {
  const { supabase } = await db();
  const { data } = await supabase.from("breakdown_incidents").select("asset_id").eq("id", incidentId).maybeSingle();
  const assetId = (data as { asset_id: string } | null)?.asset_id;
  if (!assetId) return fail("Breakdown not found.");
  const { error } = await supabase.from("breakdown_incidents").update({ resolved_at: new Date().toISOString() }).eq("id", incidentId);
  if (error) return fail(error.message);
  const { data: open } = await supabase
    .from("breakdown_incidents")
    .select("id")
    .eq("asset_id", assetId)
    .is("resolved_at", null);
  if (!open || open.length === 0) {
    await supabase.from("assets").update({ status: "available" }).eq("id", assetId);
  }
  return saved();
}

export async function markNotificationReadRecord(notificationId: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("organization_id", orgId);
  if (error) return fail(error.message);
  return saved();
}

export async function adjustPartsRecord(input: AdjustPartsStockInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data } = await supabase.from("spare_parts").select("quantity_on_hand").eq("id", input.sparePartId).maybeSingle();
  const current = Number((data as { quantity_on_hand: number } | null)?.quantity_on_hand ?? 0);
  const next = current + input.quantityDelta;
  if (next < 0) return fail("Stock cannot go below zero.");
  const { error } = await supabase.from("spare_parts").update({ quantity_on_hand: next }).eq("id", input.sparePartId);
  if (error) return fail(error.message);
  await supabase.from("inventory_movements").insert({
    organization_id: orgId,
    spare_part_id: input.sparePartId,
    quantity_delta: input.quantityDelta,
    reason: input.reason,
  });
  return saved();
}

export async function updateInvoiceLineRecord(input: {
  invoiceId: string;
  lineId: string;
  quantity: number;
  unitPriceInr: number;
}): Promise<Ok> {
  const { orgId, supabase } = await db();
  if (!(input.quantity > 0)) return fail("Quantity must be greater than 0.");
  if (input.unitPriceInr < 0 || Number.isNaN(input.unitPriceInr)) {
    return fail("Unit price cannot be negative.");
  }
  const { data: invoice, error: invErr } = await supabase
    .from("invoices")
    .select("id, status")
    .eq("id", input.invoiceId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (invErr || !invoice) return fail(invErr?.message ?? "Invoice not found.");
  if ((invoice as { status: string }).status !== "draft") {
    return fail("Only draft invoices can be edited.");
  }
  const { data: line, error: lineErr } = await supabase
    .from("invoice_items")
    .select("id, tax_rate_pct, discount_inr")
    .eq("id", input.lineId)
    .eq("invoice_id", input.invoiceId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (lineErr || !line) return fail(lineErr?.message ?? "Invoice line not found.");

  const taxRatePct = Number((line as { tax_rate_pct?: number }).tax_rate_pct ?? 0);
  const discountInr = Number((line as { discount_inr?: number }).discount_inr ?? 0);
  const lineSubtotal = Math.max(Math.round((input.quantity * input.unitPriceInr - discountInr) * 100) / 100, 0);
  const taxAmount = Math.round(lineSubtotal * (taxRatePct / 100) * 100) / 100;
  const lineTotal = Math.round((lineSubtotal + taxAmount) * 100) / 100;

  const { error: updLineErr } = await supabase
    .from("invoice_items")
    .update({
      quantity: input.quantity,
      unit_price_inr: input.unitPriceInr,
      tax_amount_inr: taxAmount,
      line_total_inr: lineTotal,
    })
    .eq("id", input.lineId)
    .eq("invoice_id", input.invoiceId)
    .eq("organization_id", orgId);
  if (updLineErr) return fail(updLineErr.message);

  const { data: allLines } = await supabase
    .from("invoice_items")
    .select("quantity, unit_price_inr, discount_inr, tax_amount_inr, line_total_inr")
    .eq("invoice_id", input.invoiceId)
    .eq("organization_id", orgId);
  const items = (allLines ?? []) as {
    quantity: number;
    unit_price_inr: number;
    discount_inr: number;
    tax_amount_inr: number;
    line_total_inr: number;
  }[];
  const subtotalInr = Math.round(
    items.reduce((sum, item) => sum + Math.max(Number(item.quantity) * Number(item.unit_price_inr) - Number(item.discount_inr ?? 0), 0), 0) * 100,
  ) / 100;
  const taxInr = Math.round(items.reduce((sum, item) => sum + Number(item.tax_amount_inr ?? 0), 0) * 100) / 100;
  const totalInr = Math.round((subtotalInr + taxInr) * 100) / 100;

  const { error: updInvErr } = await supabase
    .from("invoices")
    .update({ subtotal_inr: subtotalInr, tax_inr: taxInr, total_inr: totalInr })
    .eq("id", input.invoiceId)
    .eq("organization_id", orgId);
  if (updInvErr) return fail(updInvErr.message);
  return saved();
}

export async function issueInvoiceRecord(invoiceId: string, managerOverride = false): Promise<Ok> {
  const { supabase } = await db();
  const { data: invoice } = await supabase.from("invoices").select("status").eq("id", invoiceId).maybeSingle();
  if (!invoice) return fail("Invoice not found.");
  if ((invoice as { status: string }).status !== "draft") return fail("Invoice is already issued.");
  const { data: items } = await supabase.from("invoice_items").select("work_order_id").eq("invoice_id", invoiceId);
  const workOrderId = ((items ?? []) as { work_order_id: string | null }[]).find((i) => i.work_order_id)?.work_order_id;
  if (workOrderId && !managerOverride) {
    const { data: confirmation } = await supabase
      .from("farmer_confirmations")
      .select("id")
      .eq("work_order_id", workOrderId)
      .order("confirmed_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!confirmation) return fail("Farmer confirmation is required before issuing the invoice.");
    const { data: measure } = await supabase
      .from("field_measurements")
      .select("is_disputed")
      .eq("work_order_id", workOrderId)
      .eq("is_disputed", true)
      .limit(1);
    if (measure && measure.length > 0) return fail("Resolve the acreage dispute before issuing the invoice.");
  }
  const { error } = await supabase
    .from("invoices")
    .update({ status: "issued", issued_at: new Date().toISOString() })
    .eq("id", invoiceId);
  if (error) return fail(error.message);
  return saved();
}

export async function recordPaymentRecord(input: RecordPaymentInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: invoice } = await supabase
    .from("invoices")
    .select("status, total_inr, paid_inr, customer_id")
    .eq("id", input.invoiceId)
    .maybeSingle();
  const row = invoice as { status: string; total_inr: number; paid_inr: number; customer_id: string } | null;
  if (!row) return fail("Invoice not found.");
  if (!["issued", "partially_paid"].includes(row.status)) return fail("Issue the invoice before recording a payment.");
  const outstanding = Number(row.total_inr) - Number(row.paid_inr);
  const allocated = Math.min(input.amountInr, outstanding);
  const { data: payment, error } = await supabase
    .from("payments")
    .insert({
      organization_id: orgId,
      customer_id: row.customer_id,
      invoice_id: input.invoiceId,
      amount_inr: input.amountInr,
      method: input.method,
      reference_no: input.referenceNo,
      notes: input.notes ?? null,
    })
    .select("id")
    .single();
  if (error || !payment) return fail(error?.message ?? "Payment failed.");
  if (allocated > 0) {
    const { error: allocError } = await supabase.rpc("apply_payment_allocation", {
      p_payment_id: (payment as { id: string }).id,
      p_invoice_id: input.invoiceId,
      p_amount_inr: allocated,
    });
    if (allocError) return fail(rpcMessage(allocError));
  }
  return saved();
}

export async function recordDeferredPromiseRecord(input: DeferredPromiseInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: invoice } = await supabase.from("invoices").select("customer_id").eq("id", input.invoiceId).maybeSingle();
  const customerId = (invoice as { customer_id: string } | null)?.customer_id;
  if (!customerId) return fail("Invoice not found.");
  const { error } = await supabase.from("deferred_payment_promises").insert({
    organization_id: orgId,
    customer_id: customerId,
    invoice_id: input.invoiceId,
    promised_amount_inr: input.promisedAmountInr,
    promise_date: input.promiseDate,
    crop_note: input.cropNote,
    status: "open",
  });
  if (error) return fail(error.message);
  return saved();
}

export async function settleDepositRecord(input: SettleDepositInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data } = await supabase.from("deposits").select("amount_inr").eq("id", input.depositId).maybeSingle();
  const amount = Number((data as { amount_inr: number } | null)?.amount_inr ?? 0);
  const refund = Math.max(0, amount - input.deductionInr);
  const status = refund <= 0 ? "forfeited" : input.deductionInr > 0 ? "partially_refunded" : "refunded";
  const { error } = await supabase.from("deposits").update({ status }).eq("id", input.depositId);
  if (error) return fail(error.message);
  if (refund > 0) {
    await supabase.from("refunds").insert({ organization_id: orgId, deposit_id: input.depositId, amount_inr: refund });
  }
  return saved();
}

export async function upsertRateCardRecord(input: UpsertRateCardInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase.from("rate_cards").insert({
    organization_id: orgId,
    sku: input.sku,
    label: input.label,
    unit: input.unit,
    rate_inr: input.rateInr,
    tax_rate_pct: input.taxRatePct,
    is_active: true,
  });
  if (error) return fail(error.message);
  return saved();
}

export async function addExpenseRecord(input: AddExpenseInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const noteParts = [input.notes?.trim() ?? ""];
  if (input.category === "fuel" && input.liters && input.liters > 0) {
    noteParts.unshift(`${input.liters} L`);
  }
  if (!input.assetId && input.machineName?.trim()) {
    noteParts.push(input.machineName.trim());
  }
  const { error } = await supabase.from("operational_expenses").insert({
    organization_id: orgId,
    category: input.category,
    asset_id: optionalUuid(input.assetId),
    amount_inr: input.amountInr,
    notes: noteParts.filter(Boolean).join(" · "),
  });
  if (error) return fail(error.message);
  return saved();
}

export async function createManualInvoiceRecord(input: CreateInvoiceInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const total = Math.round(input.quantity * input.unitPriceInr * 100) / 100;
  const invoiceNo = `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
  const now = new Date().toISOString();
  const { data: invoice, error } = await supabase
    .from("invoices")
    .insert({
      organization_id: orgId,
      invoice_no: invoiceNo,
      customer_id: input.customerId,
      status: input.issueImmediately ? "issued" : "draft",
      issued_at: input.issueImmediately ? now : null,
      season: input.season?.trim() || null,
      subtotal_inr: total,
      tax_inr: 0,
      total_inr: total,
      gst_zero_rated: true,
    })
    .select("id")
    .single();
  if (error || !invoice) return fail(error?.message ?? "Could not create invoice.");
  const { error: lineErr } = await supabase.from("invoice_items").insert({
    organization_id: orgId,
    invoice_id: (invoice as { id: string }).id,
    description: input.description,
    quantity: input.quantity,
    unit: input.unit,
    unit_price_inr: input.unitPriceInr,
    line_total_inr: total,
    tax_rate_pct: 0,
  });
  if (lineErr) return fail(lineErr.message);
  return saved();
}

export async function createEquipmentLoanRecord(input: CreateLoanInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: loan, error } = await supabase
    .from("equipment_loans")
    .insert({
      organization_id: orgId,
      asset_id: input.assetId,
      lender: input.lender,
      principal_inr: input.principalInr,
      emi_inr: input.emiInr,
    })
    .select("id")
    .single();
  if (error || !loan) return fail(error?.message ?? "Could not create equipment loan.");
  const loanId = (loan as { id: string }).id;
  const start = new Date(`${input.firstDueDate}T00:00:00`);
  const installments = Array.from({ length: input.installmentCount }, (_, i) => {
    const due = new Date(start);
    due.setMonth(due.getMonth() + i);
    return {
      organization_id: orgId,
      equipment_loan_id: loanId,
      installment_no: i + 1,
      due_date: due.toISOString().slice(0, 10),
      amount_inr: input.emiInr,
      status: "due",
    };
  });
  const { error: instErr } = await supabase.from("loan_installments").insert(installments);
  if (instErr) return fail(instErr.message);
  return saved();
}

export async function createSubsidyClaimRecord(input: CreateSubsidyInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase.from("subsidy_claims").insert({
    organization_id: orgId,
    asset_id: input.assetId,
    scheme_name: input.schemeName,
    claim_percent: input.claimPercent,
    amount_inr: input.amountInr,
    status: "draft",
  });
  if (error) return fail(error.message);
  return saved();
}

export async function updateTimeEntryHoursRecord(entryId: string, hours: number): Promise<Ok> {
  const { orgId, supabase } = await db();
  if (!Number.isFinite(hours) || hours < 0) {
    return fail("Operator hours must be 0 or greater.");
  }
  const roundedHours = Math.round(hours * 100) / 100;
  const { data: existing, error: fetchError } = await supabase
    .from("operator_time_entries")
    .select("id, rate_inr, status")
    .eq("id", entryId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (fetchError) return fail(fetchError.message);
  if (!existing) return fail("Time entry not found.");
  const entry = existing as { id: string; rate_inr: number; status: string };
  if (entry.status !== "pending") {
    return fail("Only pending time entries can be adjusted.");
  }
  const totalInr = Math.round(roundedHours * Number(entry.rate_inr ?? 0) * 100) / 100;
  const { error } = await supabase
    .from("operator_time_entries")
    .update({ hours: roundedHours, total_inr: totalInr })
    .eq("id", entryId)
    .eq("organization_id", orgId)
    .eq("status", "pending");
  if (error) return fail(error.message);
  return saved();
}

export async function approveTimeEntryRecord(entryId: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase
    .from("operator_time_entries")
    .update({ status: "approved" })
    .eq("id", entryId)
    .eq("organization_id", orgId)
    .eq("status", "pending");
  if (error) return fail(error.message);
  return saved();
}

export async function markTimeEntriesPaidRecord(entryIds: string[]): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase
    .from("operator_time_entries")
    .update({ status: "paid" })
    .eq("organization_id", orgId)
    .in("id", entryIds);
  if (error) return fail(error.message);
  return saved();
}

export async function createOperatorPayoutRecord(operatorName: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { data: operator } = await supabase
    .from("operators")
    .select("id")
    .eq("organization_id", orgId)
    .eq("display_name", operatorName)
    .maybeSingle();
  const operatorId = (operator as { id: string } | null)?.id;
  if (!operatorId) return fail("Operator not found.");
  const { data: entries } = await supabase
    .from("operator_time_entries")
    .select("id, total_inr")
    .eq("organization_id", orgId)
    .eq("operator_id", operatorId)
    .eq("status", "approved");
  const list = (entries ?? []) as { id: string; total_inr: number }[];
  const total = list.reduce((sum, row) => sum + Number(row.total_inr), 0);
  if (total <= 0) return fail("No approved time to pay.");
  const { error } = await supabase.from("operator_payouts").insert({
    organization_id: orgId,
    operator_id: operatorId,
    batch_ref: `PAY-${Date.now()}`,
    amount_inr: total,
    method: "upi",
  });
  if (error) return fail(error.message);
  await supabase
    .from("operator_time_entries")
    .update({ status: "paid" })
    .eq("organization_id", orgId)
    .in("id", list.map((row) => row.id));
  return saved();
}

export async function recordLoanPaymentRecord(installmentId: string): Promise<Ok> {
  const { supabase } = await db();
  const { error } = await supabase
    .from("loan_installments")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", installmentId);
  if (error) return fail(error.message);
  return saved();
}

export async function advanceSubsidyRecord(subsidyId: string): Promise<Ok> {
  const { supabase } = await db();
  const { data } = await supabase.from("subsidy_claims").select("status").eq("id", subsidyId).maybeSingle();
  const order = ["pending", "draft", "submitted", "approved", "received"];
  const current = String((data as { status: string } | null)?.status ?? "pending");
  const next = order[Math.min(order.indexOf(current) + 1, order.length - 1)] ?? "received";
  const { error } = await supabase.from("subsidy_claims").update({ status: next }).eq("id", subsidyId);
  if (error) return fail(error.message);
  return saved();
}

export async function onboardEmployeeRecord(input: CompleteOnboardingInput): Promise<Ok> {
  const { orgId, supabase } = await db();
  const code = `EMP-${String(Date.now()).slice(-6)}`;
  const email = input.email?.trim().toLowerCase() || "";
  const password = input.password?.trim() || "";

  let organizationMemberId: string | null = null;
  if (password) {
    if (!email) {
      return fail("Enter an email address to create a login password for this staff member.");
    }
    if (password.length < 8) {
      return fail("Initial login password must be at least 8 characters.");
    }
    const admin = createAdminClient();
    if (!admin) {
      return fail("SUPABASE_SERVICE_ROLE_KEY is not configured on the server.");
    }
    const { data: createdAuth, error: authError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: input.fullName },
    });
    if (authError || !createdAuth.user) {
      return fail(authError?.message ?? "Could not create login account.");
    }
    const { data: memberRow, error: memberError } = await admin
      .from("organization_members")
      .insert({
        organization_id: orgId,
        user_id: createdAuth.user.id,
        role: input.role,
        is_active: true,
      })
      .select("id")
      .single();
    if (memberError || !memberRow) {
      await admin.auth.admin.deleteUser(createdAuth.user.id);
      return fail(memberError?.message ?? "Login created, but could not assign organization role.");
    }
    organizationMemberId = (memberRow as { id: string }).id;
  }

  const { data, error } = await supabase
    .from("employees")
    .insert({
      organization_id: orgId,
      organization_member_id: organizationMemberId,
      employee_code: code,
      full_name: input.fullName,
      email: email || null,
      phone: input.phone,
      role: input.role,
      employment_status: "onboarding",
      joining_date: input.joiningDate,
      avatar_data_url: null,
      base_salary_inr: input.baseSalaryInr,
      overtime_rate_inr: input.overtimeRateInr,
      bank_account_last4: input.bankAccountLast4 || null,
      upi_id: input.upiId || null,
      role_details: input.roleDetails,
      onboarding_checklist: input.onboardingChecklist,
    })
    .select("id")
    .single();
  if (error || !data) return fail(error?.message ?? "Could not save the employee.");
  const employeeId = (data as { id: string }).id;
  if (input.avatarDataUrl) {
    const uploaded = await uploadImageDataUrl({
      supabase,
      bucket: "employee-avatars",
      folder: `${orgId}/${employeeId}`,
      fileName: "avatar",
      value: input.avatarDataUrl,
    });
    if (uploaded.path) {
      await supabase
        .from("employees")
        .update({ avatar_storage_path: uploaded.path, avatar_data_url: null })
        .eq("id", employeeId);
    } else {
      await supabase
        .from("employees")
        .update({ avatar_data_url: input.avatarDataUrl })
        .eq("id", employeeId);
    }
  }
  if (input.payComponents.length > 0) {
    await supabase.from("employee_pay_components").insert(
      input.payComponents.map((component) => ({
        organization_id: orgId,
        employee_id: employeeId,
        kind: component.kind,
        code: component.code,
        label: component.label,
        amount_inr: component.amountInr,
      })),
    );
  }
  if (input.role === "operator" || input.roleDetails.kind === "operator") {
    const details = input.roleDetails.kind === "operator" ? input.roleDetails : null;
    const skills = details && details.skills.length > 0 ? details.skills : ["seed-drill"];
    const homeVillageId = optionalUuid(details?.homeVillageId);
    const hourlyRateInr = input.overtimeRateInr > 0 ? input.overtimeRateInr : 180;
    const { data: opRow, error: opError } = await supabase
      .from("operators")
      .insert({
        organization_id: orgId,
        display_name: input.fullName,
        phone: input.phone,
        home_village_id: homeVillageId,
        hourly_rate_inr: hourlyRateInr,
        skills,
        is_active: true,
      })
      .select("id")
      .single();
    if (opError || !opRow) {
      return fail(opError?.message ?? "Staff saved, but could not add to operators roster.");
    }
    await supabase
      .from("employees")
      .update({ operator_id: (opRow as { id: string }).id })
      .eq("id", employeeId);
  }
  return saved();
}

export async function updateChecklistRecord(employeeId: string, checklist: Record<string, boolean>): Promise<Ok> {
  const { supabase } = await db();
  const { error } = await supabase.from("employees").update({ onboarding_checklist: checklist }).eq("id", employeeId);
  if (error) return fail(error.message);
  return saved();
}

export async function removeEmployeeRecord(employeeId: string): Promise<Ok> {
  const { orgId, supabase } = await db();
  const admin = createAdminClient() ?? supabase;
  const { data: empRow, error: empErr } = await admin
    .from("employees")
    .select("id, organization_member_id, operator_id")
    .eq("id", employeeId)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (empErr || !empRow) return fail(empErr?.message ?? "Staff member not found.");
  const emp = empRow as {
    id: string;
    organization_member_id: string | null;
    operator_id: string | null;
  };

  let authUserId: string | null = null;
  if (emp.organization_member_id) {
    const { data: memberRow } = await admin
      .from("organization_members")
      .select("user_id")
      .eq("id", emp.organization_member_id)
      .eq("organization_id", orgId)
      .maybeSingle();
    authUserId = (memberRow as { user_id?: string } | null)?.user_id ?? null;
  }

  // Delete dependent employee row first
  const { error: delEmpErr } = await admin
    .from("employees")
    .delete()
    .eq("id", employeeId)
    .eq("organization_id", orgId);
  if (delEmpErr) return fail(delEmpErr.message);

  // Deactivate linked operator roster entry if present
  if (emp.operator_id) {
    await admin
      .from("operators")
      .update({ is_active: false })
      .eq("id", emp.operator_id)
      .eq("organization_id", orgId);
  }

  // Remove organization membership & login account if linked
  if (emp.organization_member_id) {
    await admin
      .from("organization_members")
      .delete()
      .eq("id", emp.organization_member_id)
      .eq("organization_id", orgId);
  }
  if (authUserId) {
    const serviceAdmin = createAdminClient();
    if (serviceAdmin) {
      await serviceAdmin.auth.admin.deleteUser(authUserId);
    }
  }

  return saved();
}

export async function addAdjustmentRecord(input: { employeeId: string; year: number; month: number; kind: "bonus" | "deduction"; label: string; amountInr: number }): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase.from("payroll_adjustments").insert({
    organization_id: orgId,
    employee_id: input.employeeId,
    payroll_year: input.year,
    payroll_month: input.month,
    kind: input.kind,
    label: input.label,
    amount_inr: input.amountInr,
  });
  if (error) return fail(error.message);
  return saved();
}

export async function markPayrollPaidRecord(year: number, month: number): Promise<Ok> {
  const { orgId, supabase } = await db();
  const { error } = await supabase.from("payroll_runs").insert({
    organization_id: orgId,
    payroll_year: year,
    payroll_month: month,
    status: "paid",
    paid_at: new Date().toISOString(),
  });
  if (error) return fail(error.message);
  return saved();
}
