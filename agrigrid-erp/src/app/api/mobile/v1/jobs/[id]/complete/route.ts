import { NextResponse } from "next/server";
import { z } from "zod";

import { processMobileJobCompletion } from "@/lib/server/integration-store";

const completeJobSchema = z.object({
  idempotencyKey: z.string().min(4).optional(),
  acresCompleted: z.coerce.number().positive(),
  meterReadingEnd: z.coerce.number().min(0),
  fuelLiters: z.coerce.number().min(0).optional(),
  farmerConfirmation: z
    .object({
      farmerName: z.string().min(1),
      method: z.enum(["otp", "signature", "verbal"]).default("otp"),
    })
    .optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const json = await request.json().catch(() => null);
  const parsed = completeJobSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION", message: parsed.error.issues[0]?.message ?? "Invalid payload" } },
      { status: 400 },
    );
  }

  const headerKey = request.headers.get("Idempotency-Key");
  const idempotencyKey = headerKey || parsed.data.idempotencyKey;
  if (!idempotencyKey) {
    return NextResponse.json(
      { error: { code: "VALIDATION", message: "Idempotency-Key header or field is required" } },
      { status: 400 },
    );
  }

  const result = processMobileJobCompletion({
    workOrderId: id,
    idempotencyKey,
    acresCompleted: parsed.data.acresCompleted,
    meterReadingEnd: parsed.data.meterReadingEnd,
    fuelLiters: parsed.data.fuelLiters,
  });

  return NextResponse.json({ ok: true, data: result }, { status: result.duplicate ? 200 : 201 });
}
