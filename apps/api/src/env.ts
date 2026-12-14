import { fileURLToPath } from "node:url";
import { z } from "zod";

const localDatabase = "postgres://wisteria:wisteria@localhost:5433/wisteria";
const localSecret = "local-development-secret-not-for-production";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4100),
  WEB_ORIGIN: z.url().default("http://localhost:3100"),
  DATABASE_URL: z.url().default(localDatabase),
  /** Signs private links such as the candidate tracker. Changing it breaks links already sent. */
  APP_SECRET: z.string().min(32).default(localSecret),
  /** Where uploaded CVs are kept. Back this folder up in production. */
  UPLOAD_DIR: z.string().min(1).default(fileURLToPath(new URL("../uploads", import.meta.url))),
  /** The product name used in emails. */
  APP_NAME: z.string().min(1).default("Wisteria"),
  /** Your email provider, as smtp://user:password@host:587. Without it, emails are printed instead. */
  SMTP_URL: z.url({ protocol: /^smtps?$/, message: "SMTP_URL must start with smtp:// or smtps://" }).optional(),
  /** The address emails come from, on a domain your provider has verified. */
  MAIL_FROM: z.email("MAIL_FROM must be an email address").optional(),
  /** Number of reverse proxies in front of the API. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

export const envRules = envSchema
  .refine((value) => value.NODE_ENV !== "production" || value.DATABASE_URL !== localDatabase, {
    path: ["DATABASE_URL"],
    message: "DATABASE_URL must be set in production",
  })
  .refine((value) => value.NODE_ENV !== "production" || value.APP_SECRET !== localSecret, {
    path: ["APP_SECRET"],
    message: "APP_SECRET must be set in production",
  })
  // Otherwise messages would be recorded as sent and never arrive.
  .refine((value) => value.NODE_ENV !== "production" || value.SMTP_URL !== undefined, {
    path: ["SMTP_URL"],
    message: "SMTP_URL must be set in production",
  })
  .refine((value) => value.SMTP_URL === undefined || value.MAIL_FROM !== undefined, {
    path: ["MAIL_FROM"],
    message: "MAIL_FROM must be set when SMTP_URL is",
  });

export const env = envRules.parse(process.env);
