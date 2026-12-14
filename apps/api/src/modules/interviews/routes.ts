import { Router, type Response } from "express";
import type { Db } from "../../db/client.js";
import { idParam } from "../../http/params.js";
import { validate } from "../../http/validate.js";
import type { Mailer } from "../../mail/mailer.js";
import type { Storage } from "../../storage/storage.js";
import { can, requirePermission } from "../organisations/permissions.js";
import { scorecardSchema } from "./schemas.js";
import { cancelInterview, interviewCv, myInterviews, sendScorecard, viewInterview } from "./service.js";

const viewer = (res: Response) => ({
  userId: res.locals.user.id as string,
  seesEverything: can(res.locals.organisation.role, "applications:read"),
});

/**
 * Mounted under one organisation, after `requireUser` and `requireMembership`. Any member
 * may be on a panel, so most routes are checked interview by interview in the service.
 */
export function interviewRoutes(db: Db, mailer: Mailer, storage: Storage) {
  const router = Router({ mergeParams: true });

  router.get("/", async (_req, res) => {
    res.json({ interviews: await myInterviews(db, res.locals.organisation, res.locals.user.id) });
  });

  router.get("/:interviewId", async (req, res) => {
    const id = idParam(req.params.interviewId);
    res.json({ interview: await viewInterview(db, res.locals.organisation, id, viewer(res)) });
  });

  router.get("/:interviewId/cv", async (req, res) => {
    const id = idParam(req.params.interviewId);
    const cv = await interviewCv(db, storage, res.locals.organisation, id, viewer(res));
    res.attachment(cv.name).set("Content-Type", cv.type).send(cv.data);
  });

  router.post("/:interviewId/scorecard", async (req, res) => {
    const id = idParam(req.params.interviewId);
    await sendScorecard(db, res.locals.organisation, id, viewer(res), validate(scorecardSchema, req.body));
    res.status(201).end();
  });

  router.post("/:interviewId/cancel", requirePermission("applications:manage"), async (req, res) => {
    await cancelInterview(db, mailer, res.locals.organisation, idParam(req.params.interviewId));
    res.status(204).end();
  });

  return router;
}
