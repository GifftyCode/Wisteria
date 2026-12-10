import type { RequestHandler } from "express";
import type { Db } from "../../db/client.js";
import { HttpError } from "../../http/errors.js";
import { findOrganisation } from "./service.js";

/**
 * The tenant guard. Every route that touches one organisation's data goes through this,
 * after `requireUser`. Later handlers read `res.locals.organisation`.
 */
export function requireMembership(db: Db): RequestHandler {
  return async (req, res, next) => {
    const organisation = await findOrganisation(db, res.locals.user.id, String(req.params.slug));
    // "Not found" rather than "forbidden", so outsiders cannot learn which companies exist.
    if (!organisation) throw new HttpError(404, "Not found");
    res.locals.organisation = organisation;
    next();
  };
}
