import type { RequestHandler } from "express";
import { HttpError } from "./errors.js";

/**
 * Stops other websites from making changes with a signed-in visitor's cookie.
 * Browsers always send Origin on cross-site writes; requests without it are not from a web page.
 */
export function sameOrigin(allowed: string): RequestHandler {
  const safe = new Set(["GET", "HEAD", "OPTIONS"]);
  return (req, _res, next) => {
    const origin = req.get("origin");
    if (!safe.has(req.method) && origin && origin !== allowed) throw new HttpError(403, "Request blocked");
    next();
  };
}
