import { z } from "zod";

export const meterReadingSchema = z.object({
  workOrderId: z.string().min(1),
  readingType: z.enum(["start", "end"]),
  engineHours: z.coerce.number().min(0, "Engine hours cannot be negative"),
});

export type MeterReadingInput = z.infer<typeof meterReadingSchema>;

export const jobMeasurementSchema = z.object({
  workOrderId: z.string().min(1),
  areaAcres: z.coerce.number().positive("Acres completed must be > 0"),
  farmerClaimedAcres: z.coerce.number().min(0).optional(),
  idleMinutes: z.coerce.number().int().min(0).default(0),
  isDisputed: z.boolean().default(false),
  notes: z.string().max(300).optional(),
});

export type JobMeasurementInput = z.infer<typeof jobMeasurementSchema>;

export const fuelEntrySchema = z.object({
  workOrderId: z.string().min(1),
  liters: z.coerce.number().positive("Liters must be > 0"),
  ratePerLiterInr: z.coerce.number().positive().default(95),
});

export type FuelEntryInput = z.infer<typeof fuelEntrySchema>;

export const farmerConfirmationSchema = z.object({
  workOrderId: z.string().min(1),
  farmerName: z.string().trim().min(2, "Farmer name required"),
  method: z.enum(["otp", "signature", "manual"]).default("otp"),
  otpVerified: z.boolean().default(true),
});

export type FarmerConfirmationInput = z.infer<typeof farmerConfirmationSchema>;

/**
 * Matches API_CONTRACTS.md mobile completion payload.
 */
export const mobileJobCompletionSchema = z.object({
  idempotencyKey: z.string().min(4),
  completedAt: z.string().min(1),
  acresCompleted: z.coerce.number().positive(),
  disputedAcres: z.boolean().default(false),
  idleMinutes: z.coerce.number().int().min(0).default(0),
  meterReadingEnd: z.coerce.number().min(0),
  fuelLiters: z.coerce.number().min(0).optional(),
  farmerConfirmation: z.object({
    farmerName: z.string().min(1),
    method: z.enum(["otp", "signature", "manual"]),
    otpVerified: z.boolean().optional(),
  }),
});
