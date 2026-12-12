import { z } from "zod";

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
