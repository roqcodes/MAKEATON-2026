import { NextResponse } from "next/server";

import { getStaffSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getOrgContext } from "@/lib/services/org";

export async function GET() {
  try {
    const org = await getOrgContext();
    const session = await getStaffSession();
    const supabase = await createClient();
    let query = supabase
      .from("work_orders")
      .select(
        `
        id,
        work_order_no,
        status,
        assigned_operator_id,
        bookings (
          booking_no,
          estimated_quantity,
          customers ( display_name ),
          villages ( name ),
          service_catalog_items ( name )
        )
      `,
      )
      .eq("organization_id", org.organizationId)
      .in("status", ["assigned", "in_progress", "paused", "scheduled"])
      .order("updated_at", { ascending: false })
      .limit(50);
    if (session?.role === "operator") {
      if (!session.operatorId) {
        return NextResponse.json({ ok: true, data: [] });
      }
      query = query.eq("assigned_operator_id", session.operatorId);
    }
    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    const jobs = (data ?? []).map((row) => {
      const booking = row.bookings as {
        booking_no?: string;
        estimated_quantity?: number;
        customers?: { display_name?: string };
        villages?: { name?: string };
        service_catalog_items?: { name?: string };
      } | null;
      return {
        id: String(row.work_order_no ?? row.id),
        bookingNo: booking?.booking_no ?? "",
        customerName: booking?.customers?.display_name ?? "",
        village: booking?.villages?.name ?? "",
        service: booking?.service_catalog_items?.name ?? "",
        areaAcres: Number(booking?.estimated_quantity ?? 0),
        machine: "",
        status: String(row.status),
      };
    });

    return NextResponse.json({ ok: true, data: jobs });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load jobs";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}