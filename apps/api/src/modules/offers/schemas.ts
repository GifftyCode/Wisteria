import { z } from "zod";
import { salaryPeriod } from "../../db/schema.js";
import { isCurrency } from "../../http/formats.js";
import { salary } from "../jobs/schemas.js";

export const offerSchema = z.object({
  salary: salary.refine((value) => value !== null && value > 0, "Enter the salary being offered"),
  currency: z.string("Choose a currency").refine(isCurrency, "Choose a currency"),
  salaryPeriod: z.enum(salaryPeriod.enumValues, "Choose monthly or yearly"),
  startDate: z
    .union([z.literal(""), z.null(), z.iso.date("Enter a valid date")])
    .optional()
    .transform((value) => value || null),
  expiresOn: z.iso.date("Choose the last day they can accept"),
  terms: z
    .string()
    .trim()
    .max(2000, "Keep this under 2,000 characters")
    .optional()
    .transform((value) => value || null),
});

export const responseSchema = z
  .object({
    response: z.enum(["accept", "decline"], "Choose accept or decline"),
    name: z.string().trim().max(100).optional(),
    reason: z
      .string()
      .trim()
      .max(1000, "Keep this under 1,000 characters")
      .optional()
      .transform((value) => value || null),
  })
  .refine((value) => value.response === "decline" || (value.name ?? "").length >= 2, {
    path: ["name"],
    message: "Type your full name to accept",
  });
