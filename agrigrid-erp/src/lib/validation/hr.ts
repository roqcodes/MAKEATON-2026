import { z } from "zod";

import type { OrgRole } from "@/lib/auth/guards";

const operatorSkills = z.enum([
  "seed-drill",
  "rotavator",
  "combine-certified",
  "straw-reaper",
  "night-shift",
]);

const roleDetailsSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("operator"),
    licenceNumber: z.string().min(1),
    licenceClass: z.string().min(1),
    licenceExpiry: z.string().min(1),
    yearsExperience: z.number().min(0),
    skills: z.array(operatorSkills),
    homeVillageId: z.string().optional(),
  }),
  z.object({
    kind: z.literal("mechanic"),
    tradeCertificateNo: z.string().min(1),
    specialisation: z.enum(["engine", "hydraulics", "electrical"]),
    yearsExperience: z.number().min(0),
  }),
  z.object({
    kind: z.literal("dispatcher"),
    languages: z.array(z.string().min(1)).min(1),
    shift: z.enum(["day", "night", "flex"]),
  }),
  z.object({
    kind: z.literal("office"),
    designation: z.string().min(1),
  }),
]);

const payComponentSchema = z.object({
  kind: z.enum(["allowance", "deduction"]),
  code: z.string().min(1).max(32),
  label: z.string().min(1),
  amountInr: z.number().min(0),
});

export const onboardingIdentitySchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email().optional().or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters.").optional().or(z.literal("")),
  phone: z.string().min(10).max(15),
  role: z.custom<OrgRole>(),
  joiningDate: z.string().min(1),
  avatarDataUrl: z.string().optional(),
});

export const onboardingPaySchema = z.object({
  baseSalaryInr: z.number().min(0),
  overtimeRateInr: z.number().min(0),
  bankAccountLast4: z.string().length(4).optional().or(z.literal("")),
  upiId: z.string().optional(),
  payComponents: z.array(payComponentSchema).default([]),
});

export const onboardingChecklistSchema = z.object({
  photo: z.boolean(),
  idProof: z.boolean(),
  bankProof: z.boolean(),
  drivingLicence: z.boolean().optional(),
});

export const completeOnboardingSchema = onboardingIdentitySchema
  .merge(onboardingPaySchema)
  .merge(
    z.object({
      roleDetails: roleDetailsSchema,
      onboardingChecklist: onboardingChecklistSchema,
    }),
  );

export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;

export const payrollAdjustmentSchema = z.object({
  employeeId: z.string().min(1),
  year: z.number().int().min(2000),
  month: z.number().int().min(1).max(12),
  kind: z.enum(["bonus", "deduction"]),
  label: z.string().min(1),
  amountInr: z.number().positive(),
});

export type PayrollAdjustmentInput = z.infer<typeof payrollAdjustmentSchema>;