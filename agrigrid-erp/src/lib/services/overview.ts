import { getOrgContext } from "@/lib/services/org";
import { createClient } from "@/lib/supabase/server";

export type OverviewMetrics = {
  openEnquiries: number;
  activeBookings: number;
  machinesUtilized: string;
  operatorsOnDuty: number;
  operatorsCapacity: number;
  villageReceivables: string;
  toolRentalsOverdue: number;
};

export type ReceivableByVillage = { village: string; amount: number };

export type ScheduleQueueRow = {
  id: string;
  farmer: string;
  village: string;
  service: string;
  acres: number;
  status: "queued" | "scheduled" | "in_progress" | "pending";
};

export type MachineUtilizationRow = { name: string; utilization: number };

export type OperationalAlert = {
  title: string;
  detail: string;
  severity: "warning" | "danger" | "info";
};

export type OverviewDashboard = {
  metrics: OverviewMetrics;
  receivablesByVillage: ReceivableByVillage[];
  scheduleQueue: ScheduleQueueRow[];
  utilizationByMachine: MachineUtilizationRow[];
  operationalAlerts: OperationalAlert[];
};

const EMPTY: OverviewDashboard = {
  metrics: {
    openEnquiries: 0,
    activeBookings: 0,
    machinesUtilized: "0%",
    operatorsOnDuty: 0,
    operatorsCapacity: 0,
    villageReceivables: "₹0",
    toolRentalsOverdue: 0,
  },
  receivablesByVillage: [],
  scheduleQueue: [],
  utilizationByMachine: [],
  operationalAlerts: [],
};

function formatInrCompact(amount: number): string {
  if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(1)}L`;
  if (amount >= 1_000) return `₹${Math.round(amount / 1_000)}k`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function mapBookingStatus(
  status: string,
): ScheduleQueueRow["status"] {
  if (status === "in_service") return "in_progress";
  if (status === "scheduled") return "scheduled";
  if (status === "queued" || status === "confirmed") return "queued";
  return "pending";
}

export async function getOverviewDashboard(): Promise<OverviewDashboard> {
  try {
    const org = await getOrgContext();
    const supabase = await createClient();
    const orgId = org.organizationId;

    const [
      enquiriesRes,
      bookingsCountRes,
      assetsRes,
      operatorsRes,
      invoicesRes,
      toolRentalsRes,
      queueRes,
      breakdownsRes,
      notificationsRes,
    ] = await Promise.all([
      supabase
        .from("enquiries")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", orgId)
        .in("status", ["open", "qualified"]),
      supabase
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", orgId)
        .not("status", "in", "(completed,cancelled,no_show)"),
      supabase
        .from("assets")
        .select("id, name, status, kind")
        .eq("organization_id", orgId)
        .neq("status", "retired"),
      supabase.from("operators").select("id, is_active").eq("organization_id", orgId),
      supabase
        .from("invoices")
        .select("total_inr, status, customer_id")
        .eq("organization_id", orgId)
        .in("status", ["issued", "partially_paid"]),
      supabase
        .from("tool_rentals")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", orgId)
        .eq("status", "overdue"),
      supabase
        .from("bookings")
        .select(
          `
          booking_no,
          status,
          estimated_quantity,
          customers ( display_name ),
          villages ( name ),
          service_catalog_items ( name )
        `,
        )
        .eq("organization_id", orgId)
        .in("status", ["queued", "confirmed", "scheduled", "in_service"])
        .order("scheduled_start", { ascending: true, nullsFirst: false })
        .limit(8),
      supabase
        .from("breakdown_incidents")
        .select("description, severity, assets ( name )")
        .eq("organization_id", orgId)
        .eq("status", "open")
        .limit(5),
      supabase
        .from("notifications")
        .select("title, body")
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

    const openEnquiries = enquiriesRes.count ?? 0;
    const activeBookings = bookingsCountRes.count ?? 0;
    const assets = assetsRes.data ?? [];
    const inUse = assets.filter((a) =>
      ["allocated", "in_service", "maintenance", "breakdown"].includes(String(a.status)),
    ).length;
    const machinesUtilized =
      assets.length > 0 ? `${Math.round((inUse / assets.length) * 100)}%` : "0%";

    const operators = operatorsRes.data ?? [];
    const operatorsOnDuty = operators.filter((o) => o.is_active !== false).length;
    const operatorsCapacity = operators.length;

    const invoiceRows = invoicesRes.data ?? [];
    const receivableTotal = invoiceRows.reduce((sum, row) => sum + Number(row.total_inr ?? 0), 0);
    const toolRentalsOverdue = toolRentalsRes.count ?? 0;

    const customerIds = [
      ...new Set(invoiceRows.map((r) => r.customer_id).filter(Boolean) as string[]),
    ];
    let receivablesByVillage: ReceivableByVillage[] = [];
    if (customerIds.length > 0) {
      const { data: customers } = await supabase
        .from("customers")
        .select("id, village_id, villages ( name )")
        .in("id", customerIds);
      const byVillage = new Map<string, number>();
      for (const inv of invoiceRows) {
        const customer = customers?.find((c) => c.id === inv.customer_id);
        const villageName =
          (customer?.villages as { name?: string } | null)?.name ?? "Unassigned";
        byVillage.set(villageName, (byVillage.get(villageName) ?? 0) + Number(inv.total_inr ?? 0));
      }
      receivablesByVillage = [...byVillage.entries()]
        .map(([village, amount]) => ({ village, amount }))
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 8);
    }

    const scheduleQueue: ScheduleQueueRow[] = (queueRes.data ?? []).map((row) => {
      const customer = row.customers as { display_name?: string } | null;
      const village = row.villages as { name?: string } | null;
      const service = row.service_catalog_items as { name?: string } | null;
      return {
        id: String(row.booking_no ?? ""),
        farmer: customer?.display_name ?? "—",
        village: village?.name ?? "—",
        service: service?.name ?? "—",
        acres: Number(row.estimated_quantity ?? 0),
        status: mapBookingStatus(String(row.status)),
      };
    });

    const utilizationByMachine: MachineUtilizationRow[] = assets
      .filter((a) => ["tractor", "harvester", "implement"].includes(String(a.kind)))
      .slice(0, 6)
      .map((a) => {
        const busy = ["allocated", "in_service"].includes(String(a.status));
        return {
          name: String(a.name),
          utilization: busy ? 75 : 15,
        };
      });

    const operationalAlerts: OperationalAlert[] = [];
    for (const b of breakdownsRes.data ?? []) {
      const assetName = (b.assets as { name?: string } | null)?.name ?? "Asset";
      operationalAlerts.push({
        title: `${assetName} breakdown`,
        detail: String(b.description ?? "Open breakdown incident"),
        severity: b.severity === "high" ? "danger" : "warning",
      });
    }
    if (toolRentalsOverdue > 0) {
      operationalAlerts.push({
        title: `${toolRentalsOverdue} tool rental${toolRentalsOverdue === 1 ? "" : "s"} overdue`,
        detail: "Review tool rentals and contact customers.",
        severity: "danger",
      });
    }
    for (const n of notificationsRes.data ?? []) {
      operationalAlerts.push({
        title: String(n.title ?? "Notification"),
        detail: String(n.body ?? ""),
        severity: "info",
      });
    }

    return {
      metrics: {
        openEnquiries,
        activeBookings,
        machinesUtilized,
        operatorsOnDuty,
        operatorsCapacity,
        villageReceivables: formatInrCompact(receivableTotal),
        toolRentalsOverdue,
      },
      receivablesByVillage,
      scheduleQueue,
      utilizationByMachine,
      operationalAlerts: operationalAlerts.slice(0, 6),
    };
  } catch {
    return EMPTY;
  }
}