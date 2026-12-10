import { z } from "zod";
import { HttpError } from "./errors.js";

export function validate<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const { fieldErrors } = z.flattenError(result.error);
  throw new HttpError(400, "Please check the highlighted fields", fieldErrors as Record<string, string[]>);
}
