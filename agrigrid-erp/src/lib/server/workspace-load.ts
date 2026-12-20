import type { FinanceState, Invoice, InvoiceLine } from "@/lib/domain/finance";
import type { FleetState, Machine } from "@/lib/domain/fleet";
import type { MachineCategory } from "@/lib/domain/status";
import { defaultRoleDetails, type EmployeeRecord, type HrState, type RoleDetails } from "@/lib/domain/hr";
import type { OperationsState, WorkOrder, WorkOrderStatus } from "@/lib/domain/operations";
import type { BookingRecord, OrchestrationState, ServiceKind } from "@/lib/domain/orchestration";
import type { BookingStatus } from "@/lib/domain/status";
import type { OrgRole } from "@/lib/auth/guards";
import { createEmptyFinanceState, createEmptyFleetState, createEmptyHrState, createEmptyOperationsState, createEmptyOrchestrationState } from "@/lib/state/empty-stores";
import { getOrgContext } from "@/lib/services/org";
import { resolveAssetImageFields } from "@/lib/media/resolve-asset-image";
import { createClient } from "@/lib/supabase/server";

export type WorkspaceSnapshot = {
  error: string | null;
  orchestration: OrchestrationState;
  operations: OperationsState;
  finance: FinanceState;
  fleet: FleetState;
  hr: HrState;
};

function paise(inr: unknown): number {
  return Math.round(Number(inr ?? 0) * 100);
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function serviceKind(code: string): ServiceKind {
  const c = code.toUpperCase();
  if (c.includes("DRILL")) return "SEED_DRILL";
  if (c.includes("REAP")) return "STRAW_REAPER";
  if (c.includes("COMBINE") || c.includes("HARVEST")) return "COMBINE";
  return "TRACTOR_ROTAVATOR";
}

function bookingStatus(status: string): BookingStatus {
  if (status === "draft") return "quoted";
  const known: BookingStatus[] = [
    "enquiry",
    "quoted",
    "confirmed",
    "queued",
    "scheduled",
    "in_service",
    "completed",
    "cancelled",
    "no_show",
  ];
  return known.includes(status as BookingStatus) ? (status as BookingStatus) : "quoted";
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

function machineCategory(kind: string, name: string): MachineCategory {
  if (kind === "harvester" && name.toLowerCase().includes("straw")) return "straw_reaper";
  if (kind === "harvester") return "combine";
  return "tractor";
}

function bounds(value: unknown): { start: string; end: string } {
  const text = typeof value === "string" ? value : "";
  const parts = text.split(",");
  const clean = (part: string) => part.replace(/[\[\]\(\)"]/g, "").trim();
  return { start: clean(parts[0] ?? ""), end: clean(parts[1] ?? "") };
}

export async function loadWorkspace(): Promise<WorkspaceSnapshot> {
  const empty = (): WorkspaceSnapshot => ({
    error: null,
    orchestration: createEmptyOrchestrationState(),
    operations: createEmptyOperationsState(),
    finance: createEmptyFinanceState(),
    fleet: createEmptyFleetState(),
    hr: createEmptyHrState(),
  });

  try {
    const org = await getOrgContext();
    const supabase = await createClient();
    const orgId = org.organizationId;

    const [
      bookingsRes,
      historyRes,
      confirmationsRes,
      resourcesRes,
      conflictsRes,
      operatorsRes,
      leaveRes,
      villagesRes,
      assetsRes,
      compatRes,
      workOrdersRes,
      metersRes,
      measuresRes,
      farmerConfRes,
      fuelRes,
      eventsRes,
      followRes,
      invoicesRes,
      itemsRes,
      paymentsRes,
      allocationsRes,
      promisesRes,
      depositsRes,
      refundsRes,
      expensesRes,
      timeRes,
      payoutsRes,
      loansRes,
      installmentsRes,
      subsidiesRes,
      rateCardsRes,
      rentalsRes,
      conditionsRes,
      schedulesRes,
      maintRes,
      breakdownsRes,
      partsRes,
      movementsRes,
      notificationsRes,
      employeesRes,
      componentsRes,
      attendanceRes,
      adjustmentsRes,
      runsRes,
      linesRes,
      customersRes,
    ] = await Promise.all([
      supabase
        .from("bookings")
        .select(
          "id, booking_no, status, pricing_unit, agreed_rate_inr, estimated_quantity, queue_position, scheduled_start, scheduled_end, travel_buffer_minutes, season, weather_note, notes, confirmed_at, group_discount_bps, source, asset_id, preferred_date, preferred_time_window, gate_note, created_at, customer_id, village_id, customers(display_name), fields(label, area_acres), villages(name), service_catalog_items(code, name)",
        )
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false }),
      supabase.from("booking_status_history").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }).limit(200),
      supabase.from("booking_confirmations").select("*").eq("organization_id", orgId).order("sent_at", { ascending: false }),
      supabase.from("booking_resources").select("id, booking_id, asset_id, operator_id, role, allocated_range, bookings(booking_no)").eq("organization_id", orgId),
      supabase.from("scheduling_conflicts").select("*").eq("organization_id", orgId).order("detected_at", { ascending: false }).limit(50),
      supabase.from("operators").select("*").eq("organization_id", orgId),
      supabase.from("operator_availability").select("*").eq("organization_id", orgId),
      supabase.from("villages").select("*").eq("organization_id", orgId).order("name"),
      supabase
        .from("assets")
        .select(
          "id, name, kind, category, registration_no, make_model, year_of_purchase, status, engine_hours, last_service_engine_hours, service_interval_hours, updated_at, created_at, mobile_pricing_unit, mobile_list_rate_inr, daily_rate_inr, image_url, sku, qty_total, deposit_inr",
        )
        .eq("organization_id", orgId)
        .order("name"),
      supabase.from("asset_compatibility").select("*").eq("organization_id", orgId),
      supabase
        .from("work_orders")
        .select(
          "id, work_order_no, status, started_at, completed_at, disputed_reason, assigned_operator_id, booking_id, bookings(booking_no, estimated_quantity, scheduled_start, agreed_rate_inr, customers(display_name, phone), fields(label), villages(name), service_catalog_items(code, name)), operators(display_name)",
        )
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false }),
      supabase.from("meter_readings").select("*").eq("organization_id", orgId).order("captured_at", { ascending: false }),
      supabase.from("field_measurements").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }),
      supabase.from("farmer_confirmations").select("*").eq("organization_id", orgId).order("confirmed_at", { ascending: false }),
      supabase.from("fuel_transactions").select("*, assets(name)").eq("organization_id", orgId),
      supabase.from("work_order_events").select("*").eq("organization_id", orgId).order("recorded_at", { ascending: false }),
      supabase.from("straw_reaper_followups").select("*").eq("organization_id", orgId),
      supabase.from("invoices").select("*, customers(display_name)").eq("organization_id", orgId).order("created_at", { ascending: false }),
      supabase.from("invoice_items").select("*").eq("organization_id", orgId),
      supabase.from("payments").select("*, customers(display_name)").eq("organization_id", orgId).order("received_at", { ascending: false }),
      supabase.from("payment_allocations").select("*, invoices(invoice_no)").eq("organization_id", orgId),
      supabase.from("deferred_payment_promises").select("*, customers(display_name), invoices(invoice_no)").eq("organization_id", orgId),
      supabase.from("deposits").select("*, tool_rentals(id, asset_id, customer_id, assets(name), customers(display_name))").eq("organization_id", orgId),
      supabase.from("refunds").select("*").eq("organization_id", orgId),
      supabase.from("operational_expenses").select("*, assets(name), work_orders(work_order_no)").eq("organization_id", orgId),
      supabase.from("operator_time_entries").select("*, operators(display_name), work_orders(work_order_no)").eq("organization_id", orgId),
      supabase.from("operator_payouts").select("*, operators(display_name)").eq("organization_id", orgId),
      supabase.from("equipment_loans").select("*, assets(name)").eq("organization_id", orgId),
      supabase.from("loan_installments").select("*").eq("organization_id", orgId),
      supabase.from("subsidy_claims").select("*, assets(name)").eq("organization_id", orgId),
      supabase.from("rate_cards").select("*").eq("organization_id", orgId),
      supabase.from("tool_rentals").select("*").eq("organization_id", orgId),
      supabase.from("tool_condition_records").select("*").eq("organization_id", orgId),
      supabase.from("maintenance_schedules").select("*").eq("organization_id", orgId),
      supabase.from("maintenance_records").select("*").eq("organization_id", orgId),
      supabase.from("breakdown_incidents").select("*").eq("organization_id", orgId),
      supabase.from("spare_parts").select("*").eq("organization_id", orgId),
      supabase.from("inventory_movements").select("*").eq("organization_id", orgId),
      supabase.from("notifications").select("*").eq("organization_id", orgId).order("created_at", { ascending: false }).limit(40),
      supabase.from("employees").select("*").eq("organization_id", orgId).order("full_name"),
      supabase.from("employee_pay_components").select("*").eq("organization_id", orgId),
      supabase.from("employee_attendance").select("*").eq("organization_id", orgId),
      supabase.from("payroll_adjustments").select("*").eq("organization_id", orgId),
      supabase.from("payroll_runs").select("*").eq("organization_id", orgId),
      supabase.from("payroll_lines").select("*").eq("organization_id", orgId),
      supabase.from("customers").select("id, display_name, phone, village_id, villages(name)").eq("organization_id", orgId),
    ]);

    const failed = [
      bookingsRes,
      historyRes,
      confirmationsRes,
      resourcesRes,
      conflictsRes,
      operatorsRes,
      leaveRes,
      villagesRes,
      assetsRes,
      compatRes,
      workOrdersRes,
      metersRes,
      measuresRes,
      farmerConfRes,
      fuelRes,
      eventsRes,
      invoicesRes,
      itemsRes,
      paymentsRes,
      allocationsRes,
      promisesRes,
      depositsRes,
      refundsRes,
      expensesRes,
      timeRes,
      payoutsRes,
      loansRes,
      installmentsRes,
      subsidiesRes,
      rateCardsRes,
      rentalsRes,
      conditionsRes,
      schedulesRes,
      maintRes,
      breakdownsRes,
      partsRes,
      movementsRes,
      notificationsRes,
      employeesRes,
      componentsRes,
      attendanceRes,
      adjustmentsRes,
      runsRes,
      linesRes,
      customersRes,
    ].find((res) => res.error);
    const error = failed?.error?.message ?? null;

    const rows = <T,>(res: { data: T[] | null }) => res.data ?? [];
    const assets = rows(assetsRes) as Record<string, unknown>[];
    const assetName = new Map(assets.map((a) => [String(a.id), String(a.name)]));

    const machines: Machine[] = assets
      .filter((a) => a.kind === "tractor" || a.kind === "harvester" || a.kind === "other")
      .map((a) => {
        const rawUnit = String(a.mobile_pricing_unit ?? "hour");
        const pricingUnit: Machine["pricingUnit"] =
          rawUnit === "acre" || rawUnit === "day" || rawUnit === "fixed" || rawUnit === "hour"
            ? rawUnit
            : "hour";
        const rawRate = a.mobile_list_rate_inr ?? a.daily_rate_inr;
        return {
          id: String(a.id),
          name: String(a.name),
          category: machineCategory(String(a.kind), String(a.name)),
          registrationNo: String(a.registration_no ?? ""),
          makeModel: String(a.make_model || a.name),
          yearOfPurchase: Number(a.year_of_purchase ?? new Date(String(a.created_at)).getFullYear()),
          status: (a.status as Machine["status"]) ?? "available",
          engineHours: Number(a.engine_hours ?? 0),
          lastServiceEngineHours: Number(a.last_service_engine_hours ?? 0),
          serviceIntervalHours: Number(a.service_interval_hours ?? 250),
          lastMeterReadingAt: String(a.updated_at ?? a.created_at),
          listRateInr: rawRate != null ? Number(rawRate) : 0,
          pricingUnit,
          ...resolveAssetImageFields({
            image_url: a.image_url as string | null,
            image_data_url: a.image_data_url as string | null,
          }),
        };
      });

    const implementsList = assets
      .filter((a) => a.kind === "implement")
      .map((a) => {
        const rawCat = String(a.category ?? "other").toLowerCase();
        const category: "seed_drill" | "rotavator" | "trolley" | "other" =
          rawCat === "seed_drill" || rawCat === "rotavator" || rawCat === "trolley"
            ? rawCat
            : String(a.name).toLowerCase().includes("drill")
              ? "seed_drill"
              : String(a.name).toLowerCase().includes("rotavat")
                ? "rotavator"
                : String(a.name).toLowerCase().includes("trolley")
                  ? "trolley"
                  : "other";
        return {
          id: String(a.id),
          name: String(a.name),
          category,
          registrationNo: String(a.registration_no ?? ""),
          makeModel: String(a.make_model || a.name),
          status: (a.status as Machine["status"]) ?? "available",
        };
      });

    const bookings: BookingRecord[] = (rows(bookingsRes) as Record<string, unknown>[]).map((row) => {
      const customer = one(row.customers as { display_name: string } | { display_name: string }[] | null);
      const field = one(row.fields as { label: string | null; area_acres: number } | null);
      const village = one(row.villages as { name: string } | null);
      const service = one(row.service_catalog_items as { code: string; name: string } | null);
      const linkedAssetName = row.asset_id ? assetName.get(String(row.asset_id)) : undefined;
      const code = serviceKind(service?.code ?? linkedAssetName ?? "");
      return {
        id: String(row.id),
        bookingNo: String(row.booking_no),
        customerId: String(row.customer_id),
        customerName: customer?.display_name ?? "Customer",
        groupDiscountBps: Number(row.group_discount_bps ?? 0),
        villageId: String(row.village_id ?? ""),
        villageName: village?.name ?? "",
        fieldLabel: field?.label ?? "Field",
        areaAcres: Number(field?.area_acres ?? row.estimated_quantity ?? 0),
        serviceCode: code,
        serviceName: service?.name ?? linkedAssetName ?? code,
        season: String(row.season ?? ""),
        status: bookingStatus(String(row.status)),
        pricingUnit: (row.pricing_unit as BookingRecord["pricingUnit"]) ?? "acre",
        baseRateInr: Number(row.agreed_rate_inr ?? 0),
        agreedRateInr: Number(row.agreed_rate_inr ?? 0),
        estimatedQuantity: Number(row.estimated_quantity ?? 0),
        queuePosition: row.queue_position == null ? undefined : Number(row.queue_position),
        confirmedAt: (row.confirmed_at as string) ?? undefined,
        scheduledStart: (row.scheduled_start as string) ?? undefined,
        scheduledEnd: (row.scheduled_end as string) ?? undefined,
        travelBufferMinutes: Number(row.travel_buffer_minutes ?? 0),
        weatherNote: (row.weather_note as string) ?? undefined,
        notes: (row.notes as string) ?? undefined,
        source: (row.source as string) ?? undefined,
        assetId: (row.asset_id as string) ?? undefined,
        preferredDate: (row.preferred_date as string) ?? undefined,
        preferredTimeWindow: (row.preferred_time_window as string) ?? undefined,
        gateNote: (row.gate_note as string) ?? undefined,
        createdAt: String(row.created_at),
      };
    });

    const bookingNo = new Map(bookings.map((b) => [b.id, b.bookingNo]));

    const orchestration: OrchestrationState = {
      bookings,
      statusHistory: (rows(historyRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        bookingId: String(row.booking_id),
        bookingNo: bookingNo.get(String(row.booking_id)) ?? "",
        fromStatus: row.from_status ? bookingStatus(String(row.from_status)) : undefined,
        toStatus: bookingStatus(String(row.to_status)),
        reason: String(row.reason ?? ""),
        actor: "Staff",
        createdAt: String(row.created_at),
      })),
      confirmations: (rows(confirmationsRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        bookingId: String(row.booking_id),
        bookingNo: bookingNo.get(String(row.booking_id)) ?? "",
        locale: "hi" as const,
        channel: "whatsapp_manual" as const,
        messageText: String(row.message_text),
        sentAt: String(row.sent_at),
      })),
      reservations: (rows(resourcesRes) as Record<string, unknown>[])
        .filter((row) => row.role !== "implement")
        .map((row) => {
          const span = bounds(row.allocated_range);
          const booking = one(row.bookings as { booking_no: string } | null);
          return {
            id: String(row.id),
            bookingId: String(row.booking_id),
            bookingNo: booking?.booking_no ?? "",
            machineId: String(row.asset_id ?? ""),
            operatorId: row.operator_id ? String(row.operator_id) : undefined,
            startsAt: span.start,
            endsAt: span.end,
            travelBufferMinutes: 0,
          };
        }),
      conflicts: (rows(conflictsRes) as Record<string, unknown>[]).map((row) => {
        const span = bounds(row.requested_range);
        return {
          id: String(row.id),
          bookingId: String(row.booking_id ?? ""),
          resourceType: row.resource_type as "machine" | "implement" | "operator",
          resourceLabel: String(row.resource_id),
          requestedStart: span.start,
          requestedEnd: span.end,
          reason: String(row.reason),
          detectedAt: String(row.detected_at),
        };
      }),
      operators: (rows(operatorsRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        displayName: String(row.display_name),
        phone: String(row.phone ?? ""),
        homeVillageId: String(row.home_village_id ?? ""),
        hourlyRateInr: Number(row.hourly_rate_inr ?? 0),
        skills: Array.isArray(row.skills) ? (row.skills as OrchestrationState["operators"][number]["skills"]) : [],
        isActive: Boolean(row.is_active),
      })),
      operatorUnavailability: (rows(leaveRes) as Record<string, unknown>[]).map((row) => {
        const span = bounds(row.unavailable_range);
        return {
          id: String(row.id),
          operatorId: String(row.operator_id),
          startsAt: span.start,
          endsAt: span.end,
          reason: String(row.reason ?? ""),
        };
      }),
      villages: (rows(villagesRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        district: String(row.district ?? ""),
        travelMinutesFromYard: Number(row.travel_minutes_from_yard ?? 30),
      })),
      machines,
      implements: implementsList,
      compatibility: (rows(compatRes) as Record<string, unknown>[]).map((row) => ({
        machineId: String(row.tractor_asset_id),
        implementId: String(row.implement_asset_id),
      })),
    };

    const meterRows = rows(metersRes) as Record<string, unknown>[];
    const measureRows = rows(measuresRes) as Record<string, unknown>[];
    const confirmRows = rows(farmerConfRes) as Record<string, unknown>[];
    const eventRows = rows(eventsRes) as Record<string, unknown>[];

    const workOrders: WorkOrder[] = (rows(workOrdersRes) as Record<string, unknown>[]).map((row) => {
      const booking = one(row.bookings as Record<string, unknown> | Record<string, unknown>[] | null) as Record<string, unknown> | null;
      const customer = booking ? one(booking.customers as { display_name: string; phone: string | null } | null) : null;
      const field = booking ? one(booking.fields as { label: string | null } | null) : null;
      const village = booking ? one(booking.villages as { name: string } | null) : null;
      const service = booking ? one(booking.service_catalog_items as { code: string; name: string } | null) : null;
      const operator = one(row.operators as { display_name: string } | null);
      const id = String(row.id);
      const meters = meterRows.filter((m) => String(m.work_order_id) === id);
      const start = meters.find((m) => m.reading_type === "start");
      const end = meters.find((m) => m.reading_type === "end");
      const measure = measureRows.find((m) => String(m.work_order_id) === id);
      const confirmation = confirmRows.find((m) => String(m.work_order_id) === id);
      const primary = (rows(resourcesRes) as Record<string, unknown>[]).find(
        (r) => String(r.booking_id) === String(row.booking_id) && r.role === "primary",
      );
      return {
        id,
        workOrderNo: String(row.work_order_no),
        bookingNo: String(booking?.booking_no ?? ""),
        serviceCode: serviceKind(service?.code ?? ""),
        serviceName: service?.name ?? "Service",
        customerName: customer?.display_name ?? "",
        customerPhone: customer?.phone ?? "",
        villageName: village?.name ?? "",
        fieldLabel: field?.label ?? "",
        bookedAcres: Number(booking?.estimated_quantity ?? 0),
        machineId: String(primary?.asset_id ?? ""),
        machineName: assetName.get(String(primary?.asset_id ?? "")) ?? "",
        assignedOperatorId: row.assigned_operator_id ? String(row.assigned_operator_id) : undefined,
        operatorName: operator?.display_name ?? "",
        scheduledDate: String(booking?.scheduled_start ?? row.started_at ?? ""),
        status: workStatus(String(row.status)),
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
              method:
                confirmation.method === "otp" ||
                confirmation.method === "signature" ||
                confirmation.method === "manual"
                  ? confirmation.method
                  : "manual",
              otpVerified: Boolean(confirmation.otp_verified ?? true),
              confirmedAt: String(confirmation.confirmed_at),
            }
          : undefined,
        evidence: [],
        events: eventRows
          .filter((e) => String(e.work_order_id) === id)
          .map((e) => ({
            id: String(e.id),
            eventType: "created" as const,
            summary: String(e.event_type),
            actor: "Staff",
            recordedAt: String(e.recorded_at),
          })),
      };
    });

    const operations: OperationsState = {
      workOrders,
      meterReadings: meterRows.map((row) => ({
        id: String(row.id),
        workOrderId: String(row.work_order_id),
        machineId: String(row.asset_id),
        readingType: row.reading_type as "start" | "end",
        engineHours: Number(row.engine_hours),
        capturedAt: String(row.captured_at),
      })),
      fuelEntries: (rows(fuelRes) as Record<string, unknown>[]).map((row) => {
        const asset = one(row.assets as { name: string } | null);
        return {
          id: String(row.id),
          workOrderId: String(row.work_order_id ?? ""),
          machineId: String(row.asset_id),
          machineName: asset?.name ?? "",
          liters: Number(row.liters),
          ratePerLiterInr: Number(row.cost_inr ?? 0) / Math.max(Number(row.liters), 1),
          costInr: Number(row.cost_inr ?? 0),
          filledAt: String(row.filled_at),
        };
      }),
      followUps: (rows(followRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        sourceWorkOrderId: String(row.source_work_order_id ?? ""),
        sourceWorkOrderNo: "",
        customerName: "",
        villageName: "",
        fieldLabel: "",
        areaAcres: Number(row.area_acres ?? 0),
        status: (row.status as "suggested" | "booked" | "declined") ?? "suggested",
        createdAt: String(row.created_at ?? new Date().toISOString()),
      })),
    };

    const itemRows = rows(itemsRes) as Record<string, unknown>[];
    const villageName = new Map(
      (rows(villagesRes) as Record<string, unknown>[]).map((v) => [String(v.id), String(v.name)]),
    );
    const customerVillage = new Map(
      (rows(customersRes) as Record<string, unknown>[]).map((c) => [String(c.id), String(c.village_id ?? "")]),
    );

    const invoices: Invoice[] = (rows(invoicesRes) as Record<string, unknown>[]).map((row) => {
      const customer = one(row.customers as { display_name: string } | null);
      const lines: InvoiceLine[] = itemRows
        .filter((item) => String(item.invoice_id) === String(row.id))
        .map((item) => ({
          id: String(item.id),
          description: String(item.description),
          workOrderRef: item.work_order_id ? String(item.work_order_id) : undefined,
          quantityHundredths: Math.round(Number(item.quantity) * 100),
          unit: (item.unit as InvoiceLine["unit"]) ?? "acre",
          unitPricePaise: paise(item.unit_price_inr),
          discountPaise: paise(item.discount_inr),
          taxRateBps: Math.round(Number(item.tax_rate_pct ?? 0) * 100),
          hsnSac: String(item.hsn_sac ?? "998599"),
          lineSubtotalPaise: paise(Number(item.quantity) * Number(item.unit_price_inr)),
          taxAmountPaise: paise(item.tax_amount_inr),
          lineTotalPaise: paise(item.line_total_inr),
        }));
      const linkedWo = lines.map((l) => l.workOrderRef).find(Boolean);
      const wo = workOrders.find((w) => w.id === linkedWo);
      return {
        id: String(row.id),
        invoiceNo: String(row.invoice_no),
        customerId: String(row.customer_id),
        customerName: customer?.display_name ?? "",
        villageName: villageName.get(customerVillage.get(String(row.customer_id)) ?? "") ?? "",
        season: String(row.season ?? ""),
        isConsolidated: Boolean(row.is_consolidated),
        status: row.status as Invoice["status"],
        taxProfileLabel: String(row.tax_profile_label ?? "farm_hire_zero_rated"),
        farmerConfirmed: Boolean(wo?.farmerConfirmation),
        hasDispute: Boolean(wo?.measurement?.isDisputed),
        lines,
        subtotalPaise: paise(row.subtotal_inr),
        discountPaise: 0,
        taxPaise: paise(row.tax_inr),
        totalPaise: paise(row.total_inr),
        paidPaise: paise(row.paid_inr),
        issueDate: String(row.issue_date),
        dueDate: String(row.due_date ?? row.issue_date),
        issuedAt: (row.issued_at as string) ?? undefined,
      };
    });

    const finance: FinanceState = {
      ...createEmptyFinanceState(),
      rateCards: (rows(rateCardsRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        sku: String(row.sku),
        label: String(row.label),
        unit: row.unit as FinanceState["rateCards"][number]["unit"],
        ratePaise: paise(row.rate_inr),
        taxRateBps: Math.round(Number(row.tax_rate_pct ?? 0) * 100),
        effectiveFrom: String(row.effective_from),
        isActive: Boolean(row.is_active),
      })),
      invoices,
      payments: (rows(paymentsRes) as Record<string, unknown>[]).map((row) => {
        const customer = one(row.customers as { display_name: string } | null);
        const allocated = (rows(allocationsRes) as Record<string, unknown>[])
          .filter((a) => String(a.payment_id) === String(row.id))
          .reduce((sum, a) => sum + paise(a.amount_inr), 0);
        return {
          id: String(row.id),
          customerId: String(row.customer_id),
          customerName: customer?.display_name ?? "",
          amountPaise: paise(row.amount_inr),
          allocatedPaise: allocated,
          method: (row.method as FinanceState["payments"][number]["method"]) ?? "cash",
          referenceNo: String(row.reference_no ?? ""),
          receivedAt: String(row.received_at),
          notes: (row.notes as string) ?? undefined,
        };
      }),
      allocations: (rows(allocationsRes) as Record<string, unknown>[]).map((row) => {
        const invoice = one(row.invoices as { invoice_no: string } | null);
        return {
          id: String(row.id),
          paymentId: String(row.payment_id),
          invoiceId: String(row.invoice_id),
          invoiceNo: invoice?.invoice_no ?? "",
          amountPaise: paise(row.amount_inr),
          createdAt: String(row.created_at),
        };
      }),
      deferredPromises: (rows(promisesRes) as Record<string, unknown>[]).map((row) => {
        const customer = one(row.customers as { display_name: string } | null);
        const invoice = one(row.invoices as { invoice_no: string } | null);
        return {
          id: String(row.id),
          customerId: String(row.customer_id),
          customerName: customer?.display_name ?? "",
          invoiceId: String(row.invoice_id),
          invoiceNo: invoice?.invoice_no ?? "",
          promisedAmountPaise: paise(row.promised_amount_inr),
          promiseDate: String(row.promise_date),
          cropNote: String(row.crop_note ?? ""),
          status: (row.status as "open" | "kept" | "overdue") ?? "open",
          createdAt: String(row.created_at),
        };
      }),
      deposits: (rows(depositsRes) as Record<string, unknown>[]).map((row) => {
        const rental = one(row.tool_rentals as Record<string, unknown> | Record<string, unknown>[] | null) as Record<string, unknown> | null;
        const asset = rental ? one(rental.assets as { name: string } | null) : null;
        const customer = rental ? one(rental.customers as { display_name: string } | null) : null;
        const amountPaise = paise(row.amount_inr);
        const refunded = (rows(refundsRes) as Record<string, unknown>[])
          .filter((r) => String(r.deposit_id) === String(row.id))
          .reduce((sum, r) => sum + paise(r.amount_inr), 0);
        const status = (row.status as FinanceState["deposits"][number]["status"]) ?? "held";
        const isSettled =
          status === "partially_refunded" || status === "forfeited" || status === "refunded";
        const deductedPaise = isSettled ? Math.max(0, amountPaise - refunded) : 0;
        return {
          id: String(row.id),
          toolRentalNo: String(rental?.id ?? "").slice(0, 8),
          customerName: customer?.display_name ?? "",
          toolName: asset?.name ?? "Tool",
          amountPaise,
          deductedPaise,
          refundedPaise: refunded,
          customerBalanceDuePaise: 0,
          status,
          createdAt: String(row.created_at),
        };
      }),
      expenses: (rows(expensesRes) as Record<string, unknown>[]).map((row) => {
        const asset = one(row.assets as { name: string } | null);
        const wo = one(row.work_orders as { work_order_no: string } | null);
        const category = String(row.category);
        const known = ["fuel", "repair", "spares", "transport", "other"] as const;
        return {
          id: String(row.id),
          category: known.includes(category as (typeof known)[number])
            ? (category as (typeof known)[number])
            : "other",
          machineName: asset?.name,
          workOrderRef: wo?.work_order_no,
          amountPaise: paise(row.amount_inr),
          incurredAt: String(row.incurred_at),
          notes: String(row.notes ?? ""),
        };
      }),
      timeEntries: (rows(timeRes) as Record<string, unknown>[]).map((row) => {
        const operator = one(row.operators as { display_name: string } | null);
        const wo = one(row.work_orders as { work_order_no: string } | null);
        return {
          id: String(row.id),
          operatorId: String(row.operator_id),
          operatorName: operator?.display_name ?? "",
          workOrderRef: wo?.work_order_no ?? "",
          hoursHundredths: Math.round(Number(row.hours) * 100),
          ratePaisePerHour: paise(row.rate_inr),
          totalPaise: paise(row.total_inr),
          workedOn: String(row.worked_on),
          status: row.status as "pending" | "approved" | "paid",
        };
      }),
      payouts: (rows(payoutsRes) as Record<string, unknown>[]).map((row) => {
        const operator = one(row.operators as { display_name: string } | null);
        return {
          id: String(row.id),
          batchRef: String(row.batch_ref),
          operatorName: operator?.display_name ?? "",
          amountPaise: paise(row.amount_inr),
          method: (row.method as "cash" | "upi") ?? "upi",
          paidAt: String(row.paid_at),
        };
      }),
      loans: (rows(loansRes) as Record<string, unknown>[]).map((row) => {
        const asset = one(row.assets as { name: string } | null);
        return {
          id: String(row.id),
          machineName: asset?.name ?? "",
          lender: String(row.lender),
          principalPaise: paise(row.principal_inr),
          emiPaise: paise(row.emi_inr),
          installments: (rows(installmentsRes) as Record<string, unknown>[])
            .filter((i) => String(i.equipment_loan_id) === String(row.id))
            .map((i) => ({
              id: String(i.id),
              installmentNo: Number(i.installment_no),
              dueDate: String(i.due_date),
              amountPaise: paise(i.amount_inr),
              status: i.status as "due" | "paid" | "overdue",
              paidAt: (i.paid_at as string) ?? undefined,
            })),
        };
      }),
      subsidies: (rows(subsidiesRes) as Record<string, unknown>[]).map((row) => {
        const asset = one(row.assets as { name: string } | null);
        const status = String(row.status);
        const mapped = ["draft", "submitted", "approved", "received"].includes(status)
          ? (status as FinanceState["subsidies"][number]["status"])
          : "draft";
        return {
          id: String(row.id),
          machineName: asset?.name ?? "",
          schemeName: String(row.scheme_name),
          claimPercent: Number(row.claim_percent ?? 0),
          amountPaise: paise(row.amount_inr),
          status: mapped,
          updatedAt: String(row.created_at ?? new Date().toISOString()),
        };
      }),
    };

    const customers = (rows(customersRes) as Record<string, unknown>[]).map((row) => {
      const village = one(row.villages as { name: string } | null);
      return {
        id: String(row.id),
        displayName: String(row.display_name),
        village: village?.name ?? "",
        phone: String(row.phone ?? ""),
      };
    });

    const fleet: FleetState = {
      ...createEmptyFleetState(),
      machines,
      implements: implementsList,
      compatibility: orchestration.compatibility,
      tools: assets
        .filter((a) => a.kind === "tool")
        .map((a) => {
          const toolId = String(a.id);
          const qtyTotal = Math.max(1, Number(a.qty_total ?? 1));
          const activeRentalsCount = (rows(rentalsRes) as Record<string, unknown>[]).filter(
            (r) =>
              String(r.asset_id) === toolId &&
              (r.status === "checked_out" || r.status === "overdue" || r.status === "reserved"),
          ).length;
          const qtyAvailable = Math.max(0, Math.min(qtyTotal, qtyTotal - activeRentalsCount));
          const dailyRate = Number(a.daily_rate_inr ?? a.mobile_list_rate_inr ?? 0);
          return {
            id: toolId,
            sku: String(a.sku ?? a.registration_no ?? a.id).slice(0, 16),
            name: String(a.name),
            category: "other" as const,
            qtyTotal,
            qtyAvailable,
            dailyRateInr: dailyRate,
            defaultDepositInr: Number(a.deposit_inr ?? 0),
            ...resolveAssetImageFields({
              image_url: a.image_url as string | null,
              image_data_url: a.image_data_url as string | null,
            }),
          };
        }),
      customers,
      toolRentals: (rows(rentalsRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        rentalNo: String(row.id).slice(0, 8),
        toolId: String(row.asset_id),
        customerId: String(row.customer_id),
        status: row.status as FleetState["toolRentals"][number]["status"],
        dailyRateInr: Number(row.daily_rate_inr),
        depositInr: Number(row.deposit_inr),
        checkedOutAt: String(row.checked_out_at ?? row.created_at),
        dueBackAt: String(row.due_back_at ?? row.created_at),
        returnedAt: (row.returned_at as string) ?? undefined,
        lateFeeInr: Number(row.late_fee_inr ?? 0),
      })),
      deposits: (rows(depositsRes) as Record<string, unknown>[]).map((row) => {
        const amountPaise = paise(row.amount_inr);
        const refunded = (rows(refundsRes) as Record<string, unknown>[])
          .filter((r) => String(r.deposit_id) === String(row.id))
          .reduce((sum, r) => sum + paise(r.amount_inr), 0);
        const rawStatus = String(row.status ?? "held");
        const isSettled =
          rawStatus === "partially_refunded" || rawStatus === "forfeited" || rawStatus === "refunded";
        const deductedPaise = isSettled ? Math.max(0, amountPaise - refunded) : 0;
        const status: FleetState["deposits"][number]["status"] =
          rawStatus === "partially_refunded" || rawStatus === "forfeited" || rawStatus === "refunded"
            ? rawStatus
            : "held";
        return {
          id: String(row.id),
          toolRentalId: String(row.tool_rental_id ?? ""),
          amountInr: amountPaise / 100,
          deductedInr: deductedPaise / 100,
          refundDueInr: refunded / 100,
          customerBalanceDueInr: 0,
          status,
          createdAt: String(row.created_at),
        };
      }),
      conditionReports: (rows(conditionsRes) as Record<string, unknown>[]).map((row) => {
        const rawGrade = String(row.condition_grade ?? "good");
        const conditionGrade: FleetState["conditionReports"][number]["conditionGrade"] =
          rawGrade === "excellent" ||
          rawGrade === "good" ||
          rawGrade === "fair" ||
          rawGrade === "damaged" ||
          rawGrade === "unusable"
            ? rawGrade
            : "good";
        const rawCodes = Array.isArray(row.damage_codes) ? row.damage_codes : [];
        return {
          id: String(row.id),
          toolRentalId: String(row.tool_rental_id),
          phase: row.phase as "checkout" | "return",
          conditionGrade,
          damageCodes: rawCodes.map(String),
          notes: String(row.condition_notes ?? ""),
          damageDeductionInr: Number(row.damage_deduction_inr ?? 0),
          photoUrl: row.photo_url ? String(row.photo_url) : undefined,
          recordedAt: String(row.recorded_at),
        };
      }),
      maintenanceSchedules: (() => {
        const persisted = (rows(schedulesRes) as Record<string, unknown>[]).map((row) => {
          const asset = assets.find((a) => String(a.id) === String(row.asset_id));
          return {
            id: String(row.id),
            machineId: String(row.asset_id),
            taskName: String(row.task_name),
            intervalEngineHours: Number(row.interval_engine_hours),
            lastServiceEngineHours: Number(asset?.last_service_engine_hours ?? row.last_service_engine_hours ?? 0),
            isActive: row.is_active !== false,
          };
        });
        const scheduledMachineIds = new Set(persisted.map((s) => s.machineId));
        const derived = machines
          .filter((m) => m.serviceIntervalHours > 0 && !scheduledMachineIds.has(m.id))
          .map((m) => ({
            id: `asset-service:${m.id}`,
            machineId: m.id,
            taskName: `${m.serviceIntervalHours}-hr Periodic Engine Service`,
            intervalEngineHours: m.serviceIntervalHours,
            lastServiceEngineHours: m.lastServiceEngineHours,
            isActive: true,
          }));
        return [...persisted, ...derived];
      })(),
      maintenanceWorkOrders: (rows(maintRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        workOrderRef: String(row.id).slice(0, 8),
        machineId: String(row.asset_id),
        taskName: "Service",
        engineHoursAtService: Number(row.engine_hours_at_service),
        costInr: Number(row.cost_inr ?? 0),
        notes: String(row.notes ?? ""),
        status: "completed" as const,
        performedAt: String(row.performed_at),
      })),
      breakdowns: (rows(breakdownsRes) as Record<string, unknown>[]).map((row) => {
        const desc = String(row.description ?? "");
        const sevMatch = desc.match(/^(low|medium|high|critical):\s*(.*)$/i);
        const severity: FleetState["breakdowns"][number]["severity"] = sevMatch
          ? (sevMatch[1].toLowerCase() as FleetState["breakdowns"][number]["severity"])
          : "high";
        const cleanDesc = sevMatch ? sevMatch[2] : desc;
        const woById = row.work_order_id
          ? workOrders.find((w) => w.id === String(row.work_order_id))?.workOrderNo
          : undefined;
        const woFromText = cleanDesc.match(/\b(WO-\d{4}-\d+)\b/i)?.[1];
        return {
          id: String(row.id),
          incidentNo: String(row.id).slice(0, 8),
          machineId: String(row.asset_id),
          workOrderRef: woById ?? woFromText,
          severity,
          status: row.resolved_at ? ("resolved" as const) : ("open" as const),
          description: cleanDesc,
          reportedByRole: "manager",
          reportedAt: String(row.reported_at),
          mechanicNotifiedAt: String(row.mechanic_notified_at ?? row.reported_at),
          resolvedAt: (row.resolved_at as string) ?? undefined,
        };
      }),
      notifications: (rows(notificationsRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        channel: "in_app" as const,
        targetRole: "mechanic" as const,
        title: String(row.title ?? "Notice"),
        body: String(row.body ?? ""),
        createdAt: String(row.created_at),
        read: Boolean(row.read_at),
      })),
      spareParts: (rows(partsRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        sku: String(row.sku),
        name: String(row.name),
        unit: "pcs",
        quantityOnHand: Number(row.quantity_on_hand),
        reorderLevel: Number(row.reorder_level ?? 0),
      })),
      inventoryMovements: (rows(movementsRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        sparePartId: String(row.spare_part_id),
        quantityDelta: Number(row.quantity_delta),
        reason: String(row.reason ?? ""),
        createdAt: String(row.created_at),
      })),
    };

    const payComponents = rows(componentsRes) as Record<string, unknown>[];
    const employeeRows = rows(employeesRes) as Record<string, unknown>[];
    const avatarPaths = employeeRows
      .map((row) => row.avatar_storage_path as string | null)
      .filter((p): p is string => Boolean(p));
    const signedAvatarMap = new Map<string, string>();
    if (avatarPaths.length > 0) {
      const { data: signed } = await supabase.storage
        .from("employee-avatars")
        .createSignedUrls(avatarPaths, 3600);
      for (const item of signed ?? []) {
        if (item.path && item.signedUrl) signedAvatarMap.set(item.path, item.signedUrl);
      }
    }
    const employees: EmployeeRecord[] = employeeRows.map((row) => {
      const role = String(row.role) as OrgRole;
      const details = row.role_details as RoleDetails | null;
      const storagePath = row.avatar_storage_path as string | null;
      return {
        id: String(row.id),
        employeeCode: String(row.employee_code),
        fullName: String(row.full_name),
        email: (row.email as string) ?? undefined,
        phone: (row.phone as string) ?? undefined,
        role,
        employmentStatus: row.employment_status as EmployeeRecord["employmentStatus"],
        joiningDate: String(row.joining_date),
        avatarDataUrl:
          (storagePath ? signedAvatarMap.get(storagePath) : undefined) ??
          (row.avatar_url as string) ??
          (row.avatar_data_url as string) ??
          undefined,
        baseSalaryPaise: paise(row.base_salary_inr),
        overtimeRatePaise: paise(row.overtime_rate_inr),
        bankAccountLast4: (row.bank_account_last4 as string) ?? undefined,
        upiId: (row.upi_id as string) ?? undefined,
        roleDetails: details && "kind" in details ? details : defaultRoleDetails(role),
        onboardingChecklist: (row.onboarding_checklist as EmployeeRecord["onboardingChecklist"]) ?? {
          photo: false,
          idProof: false,
          bankProof: false,
        },
        operatorId: (row.operator_id as string) ?? undefined,
        payComponents: payComponents
          .filter((c) => String(c.employee_id) === String(row.id))
          .map((c) => ({
            id: String(c.id),
            kind: c.kind as "allowance" | "deduction",
            code: String(c.code),
            label: String(c.label),
            amountPaise: paise(c.amount_inr),
            isActive: Boolean(c.is_active),
          })),
      };
    });

    const hr: HrState = {
      employees,
      attendance: (rows(attendanceRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        employeeId: String(row.employee_id),
        workDate: String(row.work_date),
        hoursHundredths: Math.round(Number(row.hours) * 100),
        isUnpaidLeave: Boolean(row.is_unpaid_leave),
      })),
      adjustments: (rows(adjustmentsRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        employeeId: String(row.employee_id),
        year: Number(row.payroll_year),
        month: Number(row.payroll_month),
        kind: row.kind as "bonus" | "deduction",
        label: String(row.label),
        amountPaise: paise(row.amount_inr),
      })),
      payrollRuns: (rows(runsRes) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        year: Number(row.payroll_year),
        month: Number(row.payroll_month),
        status: row.status as "draft" | "paid",
        paidAt: (row.paid_at as string) ?? undefined,
        lines: (rows(linesRes) as Record<string, unknown>[])
          .filter((line) => String(line.payroll_run_id) === String(row.id))
          .map((line) => ({
            id: String(line.id),
            employeeId: String(line.employee_id),
            breakdown: line.breakdown as HrState["payrollRuns"][number]["lines"][number]["breakdown"],
            netPaise: paise(line.net_salary_inr),
            timeEntryIds: Array.isArray(line.time_entry_ids) ? (line.time_entry_ids as string[]) : [],
          })),
      })),
    };

    return { error, orchestration, operations, finance, fleet, hr };
  } catch (err) {
    const snapshot = empty();
    snapshot.error = err instanceof Error ? err.message : "Could not load organization records.";
    return snapshot;
  }
}
