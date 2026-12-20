import { supabase } from "@/lib/supabase";
import { humanizeSupabaseError } from "@/lib/api/errors";

export type OperatorIdentity = {
  userId: string;
  email: string | null;
  organizationId: string;
  organizationName: string;
  memberId: string;
  operatorId: string | null;
  displayName: string;
  phone: string | null;
};

export type OperatorJobStatus =
  | "draft"
  | "assigned"
  | "scheduled"
  | "in_progress"
  | "paused"
  | "disputed"
  | "completed"
  | "cancelled";

export type OperatorJob = {
  id: string;
  workOrderNo: string;
  status: OperatorJobStatus;
  bookingId: string;
  bookingNo: string;
  customerName: string;
  customerPhone: string | null;
  villageName: string;
  fieldLabel: string;
  areaAcres: number;
  serviceName: string;
  assetId: string | null;
  machineName: string;
  scheduledStart: string | null;
  startedAt: string | null;
  completedAt: string | null;
  meterStart: number | null;
  meterEnd: number | null;
};

type ApiResult<T = true> = { ok: true; data: T } | { ok: false; error: string };

function one<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function fetchOperatorIdentity(): Promise<OperatorIdentity | null> {
  if (!supabase) return null;
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return null;

  const { data: member } = await supabase
    .from("organization_members")
    .select("id, organization_id, role, organizations(name)")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .eq("role", "operator")
    .limit(1)
    .maybeSingle();

  if (!member?.organization_id) return null;

  const org = one(member.organizations as { name?: string } | { name?: string }[] | null);

  const { data: employee } = await supabase
    .from("employees")
    .select("id, operator_id, full_name, phone")
    .eq("organization_member_id", member.id)
    .maybeSingle();

  const emp = employee as {
    id?: string;
    operator_id?: string | null;
    full_name?: string;
    phone?: string | null;
  } | null;

  return {
    userId: user.id,
    email: user.email ?? null,
    organizationId: String(member.organization_id),
    organizationName: org?.name ?? "AgriGrid Yard",
    memberId: String(member.id),
    operatorId: emp?.operator_id ?? null,
    displayName:
      emp?.full_name ||
      (user.user_metadata?.full_name as string | undefined) ||
      user.email?.split("@")[0] ||
      "Operator",
    phone: emp?.phone ?? null,
  };
}

export async function listMyOperatorJobs(
  identity: OperatorIdentity,
): Promise<ApiResult<OperatorJob[]>> {
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  if (!identity.operatorId) return { ok: true, data: [] };

  const { data, error } = await supabase
    .from("work_orders")
    .select(
      "id, work_order_no, status, booking_id, started_at, completed_at, bookings(booking_no, estimated_quantity, scheduled_start, asset_id, customers(display_name, phone), fields(label, area_acres), villages(name), service_catalog_items(name), assets(name))",
    )
    .eq("organization_id", identity.organizationId)
    .eq("assigned_operator_id", identity.operatorId)
    .order("created_at", { ascending: false });

  if (error) return { ok: false, error: humanizeSupabaseError(error.message) };
  const rows = (data ?? []) as Record<string, unknown>[];
  if (rows.length === 0) return { ok: true, data: [] };

  const woIds = rows.map((r) => String(r.id));
  const bookingIds = rows.map((r) => String(r.booking_id));

  const [metersRes, resourcesRes] = await Promise.all([
    supabase
      .from("meter_readings")
      .select("work_order_id, reading_type, engine_hours")
      .in("work_order_id", woIds),
    supabase
      .from("booking_resources")
      .select("booking_id, asset_id, role, assets(name)")
      .in("booking_id", bookingIds)
      .eq("role", "primary"),
  ]);

  const meterRows = (metersRes.data ?? []) as Record<string, unknown>[];
  const resRows = (resourcesRes.data ?? []) as Record<string, unknown>[];

  const jobs: OperatorJob[] = rows.map((row) => {
    const id = String(row.id);
    const bookingId = String(row.booking_id);
    const booking = one(row.bookings as Record<string, unknown> | Record<string, unknown>[] | null);
    const customer = booking
      ? one(booking.customers as { display_name?: string; phone?: string | null } | null)
      : null;
    const field = booking
      ? one(booking.fields as { label?: string | null; area_acres?: number } | null)
      : null;
    const village = booking ? one(booking.villages as { name?: string } | null) : null;
    const service = booking
      ? one(booking.service_catalog_items as { name?: string } | null)
      : null;
    const directAsset = booking ? one(booking.assets as { name?: string } | null) : null;
    const primaryRes = resRows.find((r) => String(r.booking_id) === bookingId);
    const primaryAsset = primaryRes
      ? one(primaryRes.assets as { name?: string } | null)
      : null;

    const meters = meterRows.filter((m) => String(m.work_order_id) === id);
    const startMeter = meters.find((m) => m.reading_type === "start");
    const endMeter = meters.find((m) => m.reading_type === "end");

    const machineName = primaryAsset?.name ?? directAsset?.name ?? "Assigned machine";
    const assetId = (primaryRes?.asset_id ?? booking?.asset_id ?? null) as string | null;

    return {
      id,
      workOrderNo: String(row.work_order_no),
      status: String(row.status) as OperatorJobStatus,
      bookingId,
      bookingNo: String(booking?.booking_no ?? ""),
      customerName: customer?.display_name ?? "Farmer",
      customerPhone: customer?.phone ?? null,
      villageName: village?.name ?? "",
      fieldLabel: field?.label ?? "Field",
      areaAcres: Number(field?.area_acres ?? booking?.estimated_quantity ?? 0),
      serviceName: service?.name ?? machineName,
      assetId,
      machineName,
      scheduledStart: (booking?.scheduled_start as string) ?? null,
      startedAt: (row.started_at as string) ?? null,
      completedAt: (row.completed_at as string) ?? null,
      meterStart: startMeter ? Number(startMeter.engine_hours) : null,
      meterEnd: endMeter ? Number(endMeter.engine_hours) : null,
    };
  });

  return { ok: true, data: jobs };
}

export async function startOperatorJob(
  identity: OperatorIdentity,
  job: OperatorJob,
  meterStart?: number,
): Promise<ApiResult> {
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { error } = await supabase
    .from("work_orders")
    .update({ status: "in_progress", started_at: new Date().toISOString() })
    .eq("id", job.id)
    .eq("organization_id", identity.organizationId);
  if (error) return { ok: false, error: humanizeSupabaseError(error.message) };

  await supabase.from("bookings").update({ status: "in_service" }).eq("id", job.bookingId);

  if (meterStart != null && Number.isFinite(meterStart) && job.assetId) {
    await supabase.from("meter_readings").insert({
      organization_id: identity.organizationId,
      work_order_id: job.id,
      asset_id: job.assetId,
      reading_type: "start",
      engine_hours: meterStart,
    });
    await supabase.from("work_order_events").insert({
      organization_id: identity.organizationId,
      work_order_id: job.id,
      event_type: "meter_start",
      payload: { engine_hours: meterStart },
    });
  }
  return { ok: true, data: true };
}

export async function pauseOperatorJob(
  identity: OperatorIdentity,
  job: OperatorJob,
  reason: "rain" | "breakdown" | "operator_wait",
): Promise<ApiResult> {
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { error } = await supabase
    .from("work_orders")
    .update({ status: "paused" })
    .eq("id", job.id)
    .eq("organization_id", identity.organizationId);
  if (error) return { ok: false, error: humanizeSupabaseError(error.message) };

  await supabase.from("work_order_events").insert({
    organization_id: identity.organizationId,
    work_order_id: job.id,
    event_type: "paused",
    payload: { reason },
  });

  if (reason === "breakdown" && job.assetId) {
    const desc = `high: Work order ${job.workOrderNo} paused due to machine breakdown`;
    await supabase.from("breakdown_incidents").insert({
      organization_id: identity.organizationId,
      asset_id: job.assetId,
      description: desc,
      mechanic_notified_at: new Date().toISOString(),
    });
    await supabase
      .from("assets")
      .update({ status: "breakdown" })
      .eq("id", job.assetId)
      .eq("organization_id", identity.organizationId);
    await supabase.from("notifications").insert({
      organization_id: identity.organizationId,
      channel: "in_app",
      title: `Breakdown reported (${job.workOrderNo})`,
      body: desc,
    });
  }

  return { ok: true, data: true };
}

export async function resumeOperatorJob(
  identity: OperatorIdentity,
  job: OperatorJob,
): Promise<ApiResult> {
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  const { error } = await supabase
    .from("work_orders")
    .update({ status: "in_progress" })
    .eq("id", job.id)
    .eq("organization_id", identity.organizationId);
  if (error) return { ok: false, error: humanizeSupabaseError(error.message) };

  await supabase.from("work_order_events").insert({
    organization_id: identity.organizationId,
    work_order_id: job.id,
    event_type: "resumed",
    payload: { reason: "resumed_from_pause" },
  });
  return { ok: true, data: true };
}

export async function logOperatorFuel(
  identity: OperatorIdentity,
  job: OperatorJob,
  liters: number,
  ratePerLiterInr = 95,
): Promise<ApiResult> {
  if (!supabase) return { ok: false, error: "Supabase not configured." };
  if (!job.assetId) return { ok: false, error: "No machine assigned to this job." };
  const cost = Math.round(liters * ratePerLiterInr * 100) / 100;
  const { error } = await supabase.from("fuel_transactions").insert({
    organization_id: identity.organizationId,
    asset_id: job.assetId,
    work_order_id: job.id,
    liters,
    cost_inr: cost,
  });
  if (error) return { ok: false, error: humanizeSupabaseError(error.message) };
  return { ok: true, data: true };
}

export async function completeOperatorJob(
  identity: OperatorIdentity,
  job: OperatorJob,
  input: { meterEnd?: number; acresWorked: number; farmerName: string },
): Promise<ApiResult> {
  if (!supabase) return { ok: false, error: "Supabase not configured." };

  if (input.meterEnd != null && Number.isFinite(input.meterEnd) && job.assetId) {
    if (job.meterStart != null && input.meterEnd < job.meterStart) {
      return { ok: false, error: `End meter cannot be less than start meter (${job.meterStart}).` };
    }
    await supabase.from("meter_readings").insert({
      organization_id: identity.organizationId,
      work_order_id: job.id,
      asset_id: job.assetId,
      reading_type: "end",
      engine_hours: input.meterEnd,
    });
    await supabase.from("assets").update({ engine_hours: input.meterEnd }).eq("id", job.assetId);
  }

  const { error: mErr } = await supabase.from("field_measurements").insert({
    organization_id: identity.organizationId,
    work_order_id: job.id,
    area_acres: input.acresWorked,
    operator_measured_acres: input.acresWorked,
    idle_minutes: 0,
    is_disputed: false,
  });
  if (mErr) return { ok: false, error: humanizeSupabaseError(mErr.message) };

  await supabase.from("farmer_confirmations").insert({
    organization_id: identity.organizationId,
    work_order_id: job.id,
    farmer_name: input.farmerName || job.customerName,
    method: "manual",
    otp_verified: true,
  });

  const { error } = await supabase
    .from("work_orders")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", job.id)
    .eq("organization_id", identity.organizationId);
  if (error) return { ok: false, error: humanizeSupabaseError(error.message) };

  await supabase.from("bookings").update({ status: "completed" }).eq("id", job.bookingId);
  return { ok: true, data: true };
}
