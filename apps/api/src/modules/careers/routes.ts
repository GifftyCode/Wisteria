import { Router } from "express";
import type { Db } from "../../db/client.js";
import { idParam } from "../../http/params.js";
import { careersJob, careersPage } from "./service.js";

/** Open to everyone, signed in or not. Read-only. */
export function careersRoutes(db: Db) {
  const router = Router();

  router.get("/:slug", async (req, res) => {
    res.json(await careersPage(db, req.params.slug));
  });

  router.get("/:slug/jobs/:jobId", async (req, res) => {
    res.json(await careersJob(db, req.params.slug, idParam(req.params.jobId)));
  });

  return router;
}
