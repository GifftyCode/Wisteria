import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4100),
  WEB_ORIGIN: z.url().default("http://localhost:3100"),
});

export const env = schema.parse(process.env);
