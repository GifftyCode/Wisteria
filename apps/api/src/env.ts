import { z } from "zod";

const localDatabase = "postgres://wisteria:wisteria@localhost:5433/wisteria";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4100),
  WEB_ORIGIN: z.url().default("http://localhost:3100"),
  DATABASE_URL: z.url().default(localDatabase),
  /** The product name used in emails. */
  APP_NAME: z.string().min(1).default("Wisteria"),
  /** Number of reverse proxies in front of the API. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
});

export const env = schema
  .refine((value) => value.NODE_ENV !== "production" || value.DATABASE_URL !== localDatabase, {
    path: ["DATABASE_URL"],
    message: "DATABASE_URL must be set in production",
  })
  .parse(process.env);
