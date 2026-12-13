import { z } from "zod";
import { applicationStage } from "../../db/schema.js";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => value || null);

export const applySchema = z.object({
  name: z.string("Enter your name").trim().min(2, "Enter your name").max(100),
  email: z.string("Enter your email").trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address")),
  phone: optionalText(30, "That phone number is too long").refine(
    (value) => value === null || /^\+?[\d\s()-]{7,}$/.test(value),
    "Enter a valid phone number",
  ),
  // Only web addresses: a "javascript:" link would run code when a recruiter clicks it.
  link: optionalText(300, "That link is too long").refine(
    (value) => value === null || z.url({ protocol: /^https?$/ }).safeParse(value).success,
    "Enter a full link starting with https://",
  ),
  coverLetter: optionalText(5000, "Keep your message under 5,000 characters"),
  consent: z.literal("yes", "Please agree so your application can be considered"),
});

const stage = z.enum(applicationStage.enumValues, "Unknown stage");

export const moveSchema = z.object({ from: stage, to: stage });

const lastContactedAt = z.iso.datetime("Please refresh and try again").nullable();

export const repliedSchema = z.object({ lastContactedAt });

export const messageSchema = z.object({
  lastContactedAt,
  subject: z
    .string("Write a subject")
    .trim()
    .min(1, "Write a subject")
    .max(150, "Keep the subject under 150 characters")
    // A subject is one line of an email header.
    .regex(/^[^\r\n]*$/, "Keep the subject on one line"),
  body: z.string("Write a message").trim().min(1, "Write a message").max(5000, "Keep messages under 5,000 characters"),
  /** True for a final answer, which leaves nothing more owed. */
  closes: z.boolean().default(false),
});

export const noteSchema = z.object({
  body: z.string("Write a note").trim().min(1, "Write a note").max(2000, "Keep notes under 2,000 characters"),
});
