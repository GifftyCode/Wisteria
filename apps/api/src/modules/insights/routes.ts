import { Router } from "express";
import { z } from "zod";
import type { Db } from "../../db/client.js";
import { validate } from "../../http/validate.js";
import { requirePermission } from "../organisations/permissions.js";
import { insights } from "./service.js";

const periods = { "30": 30, "90": 90, "365": 365, all: null };

const querySchema = z.object({
  period: z.enum(["30", "90", "365", "all"], "Choose a period").default("90"),
});

/** Mounted under one organisation, after `requireUser` and `requireMembership`. */
export function insightRoutes(db: Db) {
  const router = Router({ mergeParams: true });

  router.get("/", requirePermission("applications:read"), async (req, res) => {
    const { period } = validate(querySchema, req.query);
    res.json({ insights: await insights(db, res.locals.organisation.id, periods[period]) });
  });

  return router;
}
