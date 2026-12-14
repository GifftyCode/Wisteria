import { Router, type Request } from "express";
import type { Db } from "../../db/client.js";
import { HttpError } from "../../http/errors.js";
import { idParam } from "../../http/params.js";
import { validate } from "../../http/validate.js";
import type { Mailer } from "../../mail/mailer.js";
import { requirePermission } from "../organisations/permissions.js";
import { offerSchema } from "./schemas.js";
import {
  approveOffer,
  offersToApprove,
  readOffer,
  saveOffer,
  sendOffer,
  submitOffer,
  withdrawOffer,
} from "./service.js";

/** Offers awaiting approval across the company. Mounted after the tenant guard. */
export function approvalRoutes(db: Db) {
  const router = Router({ mergeParams: true });
  router.get("/", requirePermission("offers:approve"), async (_req, res) => {
    res.json({ offers: await offersToApprove(db, res.locals.organisation) });
  });
  return router;
}

/** One application's offer. Salaries are kept from people who only review or interview. */
export function offerRoutes(db: Db, mailer: Mailer) {
  const router = Router({ mergeParams: true });
  router.use(requirePermission("applications:manage"));
  const application = (req: Request) => idParam(req.params.applicationId);

  router.get("/", async (req, res) => {
    res.json(await readOffer(db, res.locals.organisation, application(req)));
  });

  router.put("/", async (req, res) => {
    const input = validate(offerSchema, req.body);
    await saveOffer(db, res.locals.organisation, application(req), res.locals.user.id, input);
    res.status(204).end();
  });

  router.post("/submit", async (req, res) => {
    await submitOffer(db, mailer, res.locals.organisation, application(req));
    res.status(204).end();
  });

  router.post("/approve", requirePermission("offers:approve"), async (req, res) => {
    const offerId = idParam(req.body?.offerId);
    await approveOffer(db, res.locals.organisation, application(req), res.locals.user.id, offerId);
    res.status(204).end();
  });

  router.post("/send", async (req, res) => {
    const sender = res.locals.user;
    if (!sender.emailVerifiedAt) throw new HttpError(403, "Please confirm your email before sending offers");
    await sendOffer(db, mailer, res.locals.organisation, application(req), sender);
    res.status(204).end();
  });

  router.post("/withdraw", async (req, res) => {
    await withdrawOffer(db, res.locals.organisation, application(req));
    res.status(204).end();
  });

  return router;
}
