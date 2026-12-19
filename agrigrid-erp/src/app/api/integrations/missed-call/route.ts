import { NextResponse } from "next/server";
import { z } from "zod";

import { verifyIntegrationKey } from "@/lib/auth/guards";
import { createWebhookEnquiry } from "@/lib/server/integration-store";

const missedCallSchema = z.object({
  phone: z.string().trim().min(7, "Phone number is required").max(20),
  missedAt: z.string().optional(),
});

export async function POST(request: Request) {
  if (!verifyIntegrationKey(request)) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Invalid or missing X-AgriGrid-Integration-Key" } },
      { status: 401 },
    );
  }

  const json = await request.json().catch(() => null);
  const parsed = missedCallSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION", message: parsed.error.issues[0]?.message ?? "Invalid payload" } },
      { status: 400 },
    );
  }

  const enquiry = createWebhookEnquiry({
    channel: "missed_call",
    phone: parsed.data.phone,
  });

  return NextResponse.json({ ok: true, data: enquiry }, { status: 201 });
}
