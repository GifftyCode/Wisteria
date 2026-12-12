import { z } from "zod";
import { HttpError } from "./errors.js";

/** An id from the address. Anything that is not an id is simply not found. */
export function idParam(value: unknown) {
  const result = z.uuid().safeParse(value);
  if (!result.success) throw new HttpError(404, "Not found");
  return result.data;
}
