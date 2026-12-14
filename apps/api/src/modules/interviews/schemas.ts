import { z } from "zod";
import { interviewMode, recommendation } from "../../db/schema.js";

export const scheduleSchema = z.object({
  startsAt: z.iso.datetime({ local: true, precision: -1, message: "Choose a date and time" }),
  durationMinutes: z
    .number("Choose how long")
    .int()
    .min(15, "Allow at least 15 minutes")
    .max(240, "Keep it to 4 hours"),
  mode: z.enum(interviewMode.enumValues, "Choose how you will meet"),
  location: z.string("Say where").trim().min(2, "Say where, or paste the meeting link").max(300),
  interviewerIds: z
    .array(z.uuid(), "Choose at least one interviewer")
    .min(1, "Choose at least one interviewer")
    .max(8, "Keep the panel to 8 people"),
});

export const scorecardSchema = z.object({
  /** One per criterion, in order. Null means it did not come up. */
  scores: z.array(z.number().int().min(1).max(4).nullable()).max(50),
  recommendation: z.enum(recommendation.enumValues, "Choose your recommendation"),
  notes: z
    .string()
    .trim()
    .max(3000, "Keep notes under 3,000 characters")
    .optional()
    .transform((value) => value || null),
});
