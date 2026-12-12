import { Router } from "express";
import type { Db } from "../../db/client.js";
import { idParam } from "../../http/params.js";
import type { Storage } from "../../storage/storage.js";
import { requirePermission } from "../organisations/permissions.js";
import { deleteApplication, findApplication, listApplications, readCv } from "./service.js";

/** Mounted under one organisation, after `requireUser` and `requireMembership`. */
export function applicationRoutes(db: Db, storage: Storage) {
  const router = Router({ mergeParams: true });
  const read = requirePermission("applications:read");

  router.get("/", read, async (req, res) => {
    const jobId = req.query.jobId === undefined ? undefined : idParam(req.query.jobId);
    res.json({ applications: await listApplications(db, res.locals.organisation.id, jobId) });
  });

  router.get("/:applicationId", read, async (req, res) => {
    const id = idParam(req.params.applicationId);
    res.json({ application: await findApplication(db, res.locals.organisation.id, id) });
  });

  router.get("/:applicationId/cv", read, async (req, res) => {
    const cv = await readCv(db, storage, res.locals.organisation.id, idParam(req.params.applicationId));
    // Always downloaded, never displayed, so a crafted file cannot run in this site.
    res.attachment(cv.name).set("Content-Type", cv.type).send(cv.data);
  });

  router.delete("/:applicationId", requirePermission("applications:manage"), async (req, res) => {
    await deleteApplication(db, storage, res.locals.organisation.id, idParam(req.params.applicationId));
    res.status(204).end();
  });

  return router;
}
