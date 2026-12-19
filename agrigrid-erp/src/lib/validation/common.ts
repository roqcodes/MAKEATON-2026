import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const moneySchema = z
  .number()
  .nonnegative()
  .multipleOf(0.01, { message: "Use two decimal places for INR amounts" });

export const acresSchema = z.number().positive().max(10000);

export const bighaInputSchema = z.object({
  bighaValue: z.number().positive(),
  factor: z.number().positive().default(0.625),
});

export function bighaToAcres(bighaValue: number, factor: number) {
  return Number((bighaValue * factor).toFixed(4));
}

export const phoneSchema = z
  .string()
  .min(10)
  .max(15)
  .regex(/^[0-9+]+$/, "Phone must be digits or + prefix");