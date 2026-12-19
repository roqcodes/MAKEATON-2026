import { z } from "zod";

export const createBookingSchema = z.object({
  customerId: z.string().min(1, "Select a customer"),
  customerName: z.string().min(2),
  farmerGroupLabel: z.string().optional(),
  groupDiscountBps: z.coerce.number().int().min(0).max(5000).default(0),
  villageId: z.string().min(1, "Select a village"),
  fieldLabel: z.string().min(2, "Field label is required"),
  areaAcres: z.coerce.number().positive("Area must be > 0"),
  serviceCode: z.enum(["SEED_DRILL", "TRACTOR_ROTAVATOR", "COMBINE", "STRAW_REAPER"]),
  season: z.string().default("Kharif 2026"),
  estimatedQuantity: z.coerce.number().positive().optional(),
  notes: z.string().max(300).optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const reorderQueueSchema = z.object({
  bookingId: z.string().min(1),
  newPosition: z.coerce.number().int().min(1, "Position must be ≥ 1"),
  reason: z.string().trim().min(5, "Audit reason is mandatory (min 5 chars)").max(240),
});

export type ReorderQueueInput = z.infer<typeof reorderQueueSchema>;

export const allocateScheduleSchema = z.object({
  bookingId: z.string().min(1, "Select a booking"),
  machineId: z.string().min(1, "Select a machine"),
  implementId: z.string().optional(),
  operatorId: z.string().optional(),
  startsAt: z.string().min(1, "Start time required"),
  endsAt: z.string().min(1, "End time required"),
  travelBufferMinutes: z.coerce.number().int().min(0).max(240).default(30),
});

export type AllocateScheduleInput = z.infer<typeof allocateScheduleSchema>;

export const rainRescheduleSchema = z.object({
  bookingIds: z.array(z.string().min(1)).min(1, "Select at least one booking"),
  shiftDays: z.coerce.number().int().min(1, "Shift must be at least 1 day").max(30),
  weatherNote: z.string().trim().min(4, "Provide a weather/rain note").max(200),
});

export type RainRescheduleInput = z.infer<typeof rainRescheduleSchema>;

export const createOperatorSchema = z.object({
  displayName: z.string().trim().min(2, "Operator name required").max(80),
  phone: z.string().trim().min(10, "Valid phone required").max(15),
  homeVillageId: z.string().min(1, "Select home village"),
  hourlyRateInr: z.coerce.number().min(50).max(2000),
  skills: z
    .array(z.enum(["seed-drill", "rotavator", "combine-certified", "straw-reaper", "night-shift"]))
    .min(1, "Pick at least one skill"),
});

export type CreateOperatorInput = z.infer<typeof createOperatorSchema>;

export const operatorLeaveSchema = z.object({
  operatorId: z.string().min(1),
  startsAt: z.string().min(1),
  endsAt: z.string().min(1),
  reason: z.string().trim().min(3, "Reason required").max(160),
});

export type OperatorLeaveInput = z.infer<typeof operatorLeaveSchema>;
