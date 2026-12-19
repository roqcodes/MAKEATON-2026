import { NextResponse } from "next/server";
import { z } from "zod";

import { verifyIntegrationKey } from "@/lib/auth/guards";
import { createWebhookEnquiry } from "@/lib/server/integration-store";

const whatsappSchema = z.object({
  phone: z.string().trim().min(7, "Phone number is required").max(20),
  message: z.string().trim().min(1, "Message body is required").max(1000),
});

export async function POST(request: Request) {
  if (!verifyIntegrationKey(request)) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Invalid or missing X-AgriGrid-Integration-Key" } },
      { status: 401 },
    );
  }

  const json = await request.json().catch(() => null);
  const parsed = whatsappSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION", message: parsed.error.issues[0]?.message ?? "Invalid payload" } },
      { status: 400 },
    );
  }

  const enquiry = createWebhookEnquiry({
    channel: "whatsapp",
    phone: parsed.data.phone,
    body: parsed.data.message,
  });

  return NextResponse.json({ ok: true, data: enquiry }, { status: 201 });
}
