/**
 * Lightweight server-side stub store for Phase 07 integration webhooks
 * and mobile operator idempotency checks (mirrors Supabase behavior in demo mode).
 */

export type WebhookEnquiryRecord = {
  id: string;
  channel: "missed_call" | "whatsapp";
  phone: string;
  body?: string;
  receivedAt: string;
  status: "open";
};

export type MobileCompletionResult = {
  workOrderId: string;
  status: "completed";
  idempotencyKey: string;
  duplicate: boolean;
  acresCompleted: number;
  meterReadingEnd: number;
  fuelLiters?: number;
  processedAt: string;
};

const enquiryLog: WebhookEnquiryRecord[] = [];
const idempotencyCache = new Map<string, MobileCompletionResult>();

export function createWebhookEnquiry(input: {
  channel: "missed_call" | "whatsapp";
  phone: string;
  body?: string;
}): WebhookEnquiryRecord {
  const record: WebhookEnquiryRecord = {
    id: `enq-${input.channel}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    channel: input.channel,
    phone: input.phone.trim(),
    body: input.body?.trim(),
    receivedAt: new Date().toISOString(),
    status: "open",
  };
  enquiryLog.unshift(record);
  return record;
}

export function listWebhookEnquiries(): WebhookEnquiryRecord[] {
  return [...enquiryLog];
}

export function processMobileJobCompletion(input: {
  workOrderId: string;
  idempotencyKey: string;
  acresCompleted: number;
  meterReadingEnd: number;
  fuelLiters?: number;
}): MobileCompletionResult {
  const existing = idempotencyCache.get(input.idempotencyKey);
  if (existing) {
    return { ...existing, duplicate: true };
  }

  const result: MobileCompletionResult = {
    workOrderId: input.workOrderId,
    status: "completed",
    idempotencyKey: input.idempotencyKey,
    duplicate: false,
    acresCompleted: input.acresCompleted,
    meterReadingEnd: input.meterReadingEnd,
    fuelLiters: input.fuelLiters,
    processedAt: new Date().toISOString(),
  };

  idempotencyCache.set(input.idempotencyKey, result);
  return result;
}
