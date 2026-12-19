import { z } from "zod";

export const upsertRateCardSchema = z.object({
  sku: z.string().trim().min(2).max(40),
  label: z.string().trim().min(2).max(80),
  unit: z.enum(["hour", "acre", "day", "fixed"]),
  rateInr: z.coerce.number().min(0),
  taxRatePct: z.coerce.number().min(0).max(28).default(0),
});

export type UpsertRateCardInput = z.infer<typeof upsertRateCardSchema>;

export const recordPaymentSchema = z.object({
  customerId: z.string().min(1),
  customerName: z.string().min(2),
  invoiceId: z.string().min(1),
  amountInr: z.coerce.number().positive("Amount must be > 0"),
  method: z.enum(["cash", "upi", "bank_transfer", "adjustment"]),
  referenceNo: z.string().trim().min(2, "Reference required").max(60),
  notes: z.string().max(240).optional(),
});

export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;

export const deferredPromiseSchema = z.object({
  invoiceId: z.string().min(1),
  promisedAmountInr: z.coerce.number().positive("Amount must be > 0"),
  promiseDate: z.string().min(1, "Pick harvest promise date"),
  cropNote: z.string().trim().min(3, "Enter crop linkage note").max(160),
});

export type DeferredPromiseInput = z.infer<typeof deferredPromiseSchema>;

export const settleDepositSchema = z.object({
  depositId: z.string().min(1),
  deductionInr: z.coerce.number().min(0),
  reason: z.string().trim().max(200).optional(),
});

export type SettleDepositInput = z.infer<typeof settleDepositSchema>;

export const addExpenseSchema = z.object({
  category: z.enum(["fuel", "repair", "spares", "transport", "other"]),
  machineName: z.string().optional(),
  amountInr: z.coerce.number().positive(),
  liters: z.coerce.number().min(0).optional(),
  notes: z.string().trim().min(3).max(200),
});

export type AddExpenseInput = z.infer<typeof addExpenseSchema>;
