import type { Storage } from "../../storage/storage.js";
import { readLogo } from "../branding/service.js";
import { Router } from "express";
import type { Db } from "../../db/client.js";
import { idParam } from "../../http/params.js";
import { careersJob, careersPage } from "./service.js";

/** Open to everyone, signed in or not. Read-only. */
export function careersRoutes(db: Db, storage: Storage) {
  const router = Router();

  router.get("/:slug", async (req, res) => {
    res.json(await careersPage(db, req.params.slug));
  });

  router.get("/:slug/jobs/:jobId", async (req, res) => {
    res.json(await careersJob(db, req.params.slug, idParam(req.params.jobId)));
  });

  router.get("/:slug/logo", async (req, res) => {
    const logo = await readLogo(db, storage, req.params.slug);
    res.set({ "Content-Type": logo.type, "Cache-Control": "public, max-age=3600" }).send(logo.data);
  });

  return router;
}
