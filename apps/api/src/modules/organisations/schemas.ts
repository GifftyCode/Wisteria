import { z } from "zod";
import { contrastWithWhite } from "../branding/colour.js";
import { memberRole } from "../../db/schema.js";
import { isCountry, isCurrency, isTimeZone } from "../../http/formats.js";

export const companySizes = ["1-10", "11-50", "51-200", "201-1000", "1000+"] as const;

export const createOrganisationSchema = z.object({
  name: z.string("Enter your company name").trim().min(2, "Enter your company name").max(100),
  industry: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => value || null),
  size: z.enum(companySizes, "Choose a company size"),
  country: z.string("Choose a country").refine(isCountry, "Choose a country"),
  currency: z.string("Choose a currency").refine(isCurrency, "Choose a currency"),
  timeZone: z.string("Unknown time zone").max(64).refine(isTimeZone, "Unknown time zone"),
});

export const settingsSchema = z
  .object({
    replyDays: z
    .number("Choose a reply promise")
    .int("Use whole days")
    .min(1, "Promise at least 1 day")
    .max(60, "Promise 60 days or fewer")
    .nullable()
      .optional(),
    fairReview: z.boolean("Choose on or off").optional(),
    brandColour: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i, "Choose a colour")
      .refine((colour) => contrastWithWhite(colour) >= 4.5, "Choose a darker colour, so white text stays readable")
      .nullable()
      .optional(),
    about: z
      .string()
      .trim()
      .max(1000, "Keep this under 1,000 characters")
      .transform((value) => value || null)
      .optional(),
  })
  .refine((settings) => Object.keys(settings).length > 0, "Nothing to change");



// Owners are made by promoting an existing member, never by invitation.
export const invitableRoles = ["hr_admin", "recruiter", "hiring_manager", "interviewer"] as const;

export const inviteSchema = z.object({
  email: z.string("Enter an email address").trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address")),
  role: z.enum(invitableRoles, "Choose a role"),
});

export const changeRoleSchema = z.object({ role: z.enum(memberRole.enumValues, "Choose a role") });

export const invitationTokenSchema = z.object({ token: z.string().min(1).max(200) });
