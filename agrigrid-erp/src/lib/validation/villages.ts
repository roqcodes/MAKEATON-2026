import { z } from "zod";

export const pricingUnits = ["hour", "acre", "day", "fixed"] as const;

export const upsertVillageSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Village name is required").max(80),
  district: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  travelMinutesFromYard: z
    .union([z.number(), z.null(), z.undefined()])
    .refine(
      (v) => v == null || (Number.isInteger(v) && v >= 0 && v <= 600),
      "Travel time must be a whole number between 0 and 600 minutes",
    )
    .transform((v) => (v == null ? null : v)),
});

export type UpsertVillageSchemaInput = z.infer<typeof upsertVillageSchema>;

export const upsertFarmerGroupSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Group name is required").max(100),
  villageIds: z
    .array(z.string().uuid())
    .min(1, "Select at least one village for the group")
    .transform((ids) => Array.from(new Set(ids))),
  leaderCustomerId: z.string().uuid("Select an existing farmer as the group leader"),
  agreedDiscountPct: z
    .number()
    .min(0, "Discount cannot be negative")
    .max(100, "Discount cannot exceed 100%"),
});

export type UpsertFarmerGroupSchemaInput = z.infer<typeof upsertFarmerGroupSchema>;

export const setFarmerGroupMembersSchema = z.object({
  farmerGroupId: z.string().uuid("Invalid farmer group"),
  customerIds: z
    .array(z.string().uuid())
    .default([])
    .transform((ids) => Array.from(new Set(ids))),
});

export type SetFarmerGroupMembersSchemaInput = z.infer<typeof setFarmerGroupMembersSchema>;

export const upsertPricingAgreementSchema = z
  .object({
    id: z.string().uuid().optional(),
    farmerGroupId: z.string().uuid("Select a farmer group"),
    serviceCatalogItemId: z.string().uuid("Select a service"),
    unit: z.enum(pricingUnits),
    rateInr: z.number().nonnegative("Rate cannot be negative").max(1_000_000),
    validFrom: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
    validTo: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => (v && v.length > 0 ? v : null)),
  })
  .refine(
    (data) => !data.validFrom || !data.validTo || data.validTo >= data.validFrom,
    { message: "End date must be on or after start date", path: ["validTo"] },
  );

export type UpsertPricingAgreementSchemaInput = z.infer<typeof upsertPricingAgreementSchema>;
