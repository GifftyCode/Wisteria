import { Router } from "express";
import type { Db } from "../../db/client.js";
import { HttpError } from "../../http/errors.js";
import { idParam } from "../../http/params.js";
import { validate } from "../../http/validate.js";
import { requirePermission } from "../organisations/permissions.js";
import { jobSchema, jobStatusSchema } from "./schemas.js";
import { changeStatus, createJob, deleteJob, findJob, listJobs, updateJob } from "./service.js";

/** Mounted under one organisation, after `requireUser` and `requireMembership`. */
export function jobRoutes(db: Db) {
  const router = Router({ mergeParams: true });
  const read = requirePermission("jobs:read");
  const manage = requirePermission("jobs:manage");

  router.get("/", read, async (_req, res) => {
    res.json({ jobs: await listJobs(db, res.locals.organisation.id) });
  });

  router.post("/", manage, async (req, res) => {
    const input = validate(jobSchema, req.body);
    res.status(201).json({ job: await createJob(db, res.locals.organisation.id, res.locals.user.id, input) });
  });

  router.get("/:jobId", read, async (req, res) => {
    res.json({ job: await findJob(db, res.locals.organisation.id, idParam(req.params.jobId)) });
  });

  router.put("/:jobId", manage, async (req, res) => {
    const id = idParam(req.params.jobId);
    const input = validate(jobSchema, req.body);
    res.json({ job: await updateJob(db, res.locals.organisation, id, input) });
  });

  router.post("/:jobId/status", manage, async (req, res) => {
    const id = idParam(req.params.jobId);
    const { status } = validate(jobStatusSchema, req.body);
    if (status === "published" && !res.locals.user.emailVerifiedAt) {
      throw new HttpError(403, "Please confirm your email before publishing jobs");
    }
    res.json({ job: await changeStatus(db, res.locals.organisation, id, status) });
  });

  router.delete("/:jobId", manage, async (req, res) => {
    await deleteJob(db, res.locals.organisation.id, idParam(req.params.jobId));
    res.status(204).end();
  });

  return router;
}
