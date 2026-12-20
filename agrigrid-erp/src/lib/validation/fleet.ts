import { z } from "zod";

const optionalImageDataUrl = z
  .string()
  .max(2_800_000)
  .refine((v) => v.startsWith("data:image/"), "Invalid image data")
  .optional();

const optionalImageUrl = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined))
  .refine((v) => !v || /^https?:\/\/.+/i.test(v), "Use a full http(s) image URL");
import {
  assetStatuses,
  breakdownSeverities,
  conditionGrades,
  machineCategories,
} from "@/lib/domain/status";

export const registerMachineSchema = z.object({
  name: z.string().trim().min(2, "Machine name is required").max(80),
  category: z.enum(machineCategories),
  registrationNo: z.string().trim().min(3, "Registration number is required").max(40),
  makeModel: z.string().trim().min(2, "Make / model is required").max(80),
  yearOfPurchase: z.coerce.number().int().min(2005).max(2030),
  status: z.enum(assetStatuses).default("available"),
  engineHours: z.coerce.number().min(0).default(0),
  serviceIntervalHours: z.coerce.number().positive("Service interval must be > 0").default(250),
  listRateInr: z.coerce.number().min(0, "Rental rate cannot be negative").default(0),
  pricingUnit: z.enum(["hour", "acre", "day", "fixed"]).default("hour"),
  imageDataUrl: optionalImageDataUrl,
  imageUrl: optionalImageUrl,
});

export type RegisterMachineInput = z.infer<typeof registerMachineSchema>;

export const updateMachineSchema = z.object({
  machineId: z.string().min(1),
  name: z.string().trim().min(2, "Machine name is required").max(80),
  category: z.enum(machineCategories),
  registrationNo: z.string().trim().min(3, "Registration number is required").max(40),
  makeModel: z.string().trim().min(2, "Make / model is required").max(80),
  yearOfPurchase: z.coerce.number().int().min(2005).max(2030),
  status: z.enum(assetStatuses),
  engineHours: z.coerce.number().min(0, "Hours cannot be negative"),
  serviceIntervalHours: z.coerce.number().positive("Service interval must be > 0"),
  listRateInr: z.coerce.number().min(0, "Rental rate cannot be negative").default(0),
  pricingUnit: z.enum(["hour", "acre", "day", "fixed"]).default("hour"),
  imageUrl: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^https?:\/\/.+/i.test(v), "Use a full http(s) image URL"),
});

export type UpdateMachineInput = z.infer<typeof updateMachineSchema>;

export const implementCategories = ["seed_drill", "rotavator", "trolley", "other"] as const;
export type ImplementCategory = (typeof implementCategories)[number];

export const registerImplementSchema = z.object({
  name: z.string().trim().min(2, "Implement name is required").max(80),
  category: z.enum(implementCategories).default("seed_drill"),
  registrationNo: z.string().trim().min(2, "Registration / code is required").max(40),
  makeModel: z.string().trim().min(2, "Make / model is required").max(80),
  status: z.enum(assetStatuses).default("available"),
});

export type RegisterImplementInput = z.infer<typeof registerImplementSchema>;

export const updateImplementSchema = registerImplementSchema.extend({
  implementId: z.string().min(1),
});

export type UpdateImplementInput = z.infer<typeof updateImplementSchema>;

const toolCategories = ["sprayer", "pump", "other"] as const;

export const registerToolSchema = z.object({
  sku: z.string().trim().min(2, "SKU is required").max(24),
  name: z.string().trim().min(2, "Tool name is required").max(80),
  category: z.enum(toolCategories),
  qtyTotal: z.coerce.number().int().min(1, "Quantity must be at least 1").max(999),
  dailyRateInr: z.coerce.number().min(0, "Daily rate cannot be negative"),
  defaultDepositInr: z.coerce.number().min(0, "Deposit cannot be negative"),
  imageDataUrl: optionalImageDataUrl,
  imageUrl: optionalImageUrl,
});

export type RegisterToolInput = z.infer<typeof registerToolSchema>;

export const updateHourMeterSchema = z.object({
  machineId: z.string().min(1),
  newEngineHours: z.coerce.number().min(0, "Hours cannot be negative"),
});

export type UpdateHourMeterInput = z.infer<typeof updateHourMeterSchema>;

export const checkoutToolSchema = z.object({
  customerId: z.string().min(1, "Select a customer"),
  toolId: z.string().min(1, "Select a tool"),
  checkedOutAt: z.string().optional(),
  dueBackAt: z.string().min(1, "Select a due date"),
  depositInr: z.coerce.number().min(0, "Deposit cannot be negative"),
  conditionGrade: z.enum(conditionGrades).default("good"),
  notes: z.string().max(300).optional().default(""),
  photoDataUrl: optionalImageDataUrl,
});

export type CheckoutToolInput = z.infer<typeof checkoutToolSchema>;

export const returnToolSchema = z.object({
  toolRentalId: z.string().min(1),
  conditionGrade: z.enum(conditionGrades),
  damageCodes: z.array(z.string()).default([]),
  manualDeductionInr: z.coerce.number().min(0).default(0),
  notes: z.string().max(300).optional().default(""),
  photoDataUrl: optionalImageDataUrl,
});

export type ReturnToolInput = z.infer<typeof returnToolSchema>;

export const completeMaintenanceSchema = z.object({
  scheduleId: z.string().min(1),
  costInr: z.coerce.number().min(0).default(0),
  sparePartId: z.string().optional(),
  sparePartQty: z.coerce.number().min(0).optional(),
  notes: z.string().max(400).optional().default(""),
});

export type CompleteMaintenanceInput = z.infer<typeof completeMaintenanceSchema>;

export const reportBreakdownSchema = z.object({
  machineId: z.string().min(1, "Select a machine"),
  workOrderRef: z.string().trim().max(40).optional().default(""),
  severity: z.enum(breakdownSeverities),
  description: z.string().trim().min(5, "Describe the issue").max(400),
});

export type ReportBreakdownInput = z.infer<typeof reportBreakdownSchema>;

export const adjustPartsStockSchema = z.object({
  sparePartId: z.string().min(1, "Select a spare part"),
  quantityDelta: z.coerce.number().refine((v) => v !== 0, "Adjustment cannot be zero"),
  reason: z.string().trim().min(3, "Reason is required").max(200),
});

export type AdjustPartsStockInput = z.infer<typeof adjustPartsStockSchema>;
