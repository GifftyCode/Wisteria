import { z } from "zod";
import { memberRole } from "../../db/schema.js";

export const companySizes = ["1-10", "11-50", "51-200", "201-1000", "1000+"] as const;

const regionNames = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
const currencies = new Set(Intl.supportedValuesOf("currency"));

function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const createOrganisationSchema = z.object({
  name: z.string("Enter your company name").trim().min(2, "Enter your company name").max(100),
  industry: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((value) => value || null),
  size: z.enum(companySizes, "Choose a company size"),
  // One check, because Intl throws on malformed codes and later checks run even after earlier ones fail.
  country: z
    .string("Choose a country")
    .refine((code) => /^[A-Z]{2}$/.test(code) && regionNames.of(code) !== undefined, "Choose a country"),
  currency: z.string("Choose a currency").refine((code) => currencies.has(code), "Choose a currency"),
  timeZone: z.string("Unknown time zone").max(64).refine(isTimeZone, "Unknown time zone"),
});

// Owners are made by promoting an existing member, never by invitation.
export const invitableRoles = ["hr_admin", "recruiter", "hiring_manager", "interviewer"] as const;

export const inviteSchema = z.object({
  email: z.string("Enter an email address").trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address")),
  role: z.enum(invitableRoles, "Choose a role"),
});

export const changeRoleSchema = z.object({ role: z.enum(memberRole.enumValues, "Choose a role") });

export const invitationTokenSchema = z.object({ token: z.string().min(1).max(200) });
