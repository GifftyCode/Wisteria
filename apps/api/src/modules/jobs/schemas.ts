import { z } from "zod";
import { employmentType, experienceLevel, jobStatus, salaryPeriod, workArrangement } from "../../db/schema.js";
import { isCountry, isCurrency } from "../../http/formats.js";

/** Empty form fields arrive as "" and are stored as null. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);

const amount = z
  .number("Enter a number, such as 600,000")
  .int("Use a whole number")
  .min(0, "Salary cannot be negative")
  .max(1e12, "That salary is too large");

// People type "600,000", so separators are removed first. Anything else unreadable is an error, never dropped.
export const salary = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value ?? null;
    const digits = value.replace(/[\s,]/g, "");
    if (digits === "") return null;
    return /^\d+(\.\d+)?$/.test(digits) ? Number(digits) : digits;
  },
  amount.nullable(),
);

// A draft only needs a title. Publishing asks for the rest (see `missingForPublishing`).
export const jobSchema = z
  .object({
    title: z.string("Enter a job title").trim().min(2, "Enter a job title").max(120),
    department: optionalText(80),
    employmentType: z.enum(employmentType.enumValues, "Choose an employment type"),
    workArrangement: z.enum(workArrangement.enumValues, "Choose a work arrangement"),
    experienceLevel: z.enum(experienceLevel.enumValues, "Choose an experience level"),
    country: optionalText(2).refine((code) => code === null || isCountry(code), "Choose a country"),
    city: optionalText(80),
    salaryMin: salary,
    salaryMax: salary,
    currency: z.string("Choose a currency").refine(isCurrency, "Choose a currency"),
    salaryPeriod: z.enum(salaryPeriod.enumValues, "Choose monthly or yearly"),
    description: z.string().trim().max(10_000).default(""),
    requirements: z
      .array(z.string().trim().max(200, "Keep each requirement under 200 characters"))
      .default([])
      .transform((lines) => [...new Set(lines.filter(Boolean))])
      .refine((lines) => lines.length <= 20, "List up to 20 requirements"),
    positions: z.coerce.number().int().min(1, "At least one position").max(1000).default(1),
    closesOn: z
      .union([z.literal(""), z.null(), z.iso.date("Enter a valid date")])
      .optional()
      .transform((value) => value || null),
  })
  .refine((job) => job.salaryMin === null || job.salaryMax === null || job.salaryMin <= job.salaryMax, {
    path: ["salaryMax"],
    message: "The highest salary is below the lowest",
  });

export type JobInput = z.output<typeof jobSchema>;

export const jobStatusSchema = z.object({ status: z.enum(jobStatus.enumValues, "Unknown status") });
