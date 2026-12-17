import { Router } from "express";
import type { Db } from "../../db/client.js";
import type { Mailer } from "../../mail/mailer.js";
import type { Storage } from "../../storage/storage.js";
import { applicationRoutes } from "../applications/routes.js";
import { validate } from "../../http/validate.js";
import { insightRoutes } from "../insights/routes.js";
import { interviewRoutes } from "../interviews/routes.js";
import { approvalRoutes, offerRoutes } from "../offers/routes.js";
import { planUsage } from "../plans/service.js";
import { logoRoutes } from "../branding/routes.js";
import { jobRoutes } from "../jobs/routes.js";
import { requireUser } from "../auth/require-user.js";
import { requireMembership } from "./membership.js";
import { requirePermission } from "./permissions.js";
import { createOrganisationSchema, settingsSchema } from "./schemas.js";
import { createOrganisation, listOrganisations, updateSettings } from "./service.js";
import { teamRoutes } from "./team-routes.js";

export function organisationRoutes(db: Db, mailer: Mailer, storage: Storage, inviteLimit: number, messageLimit: number) {
  const router = Router();

  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.use(requireUser(db));

  router.get("/", async (_req, res) => {
    res.json({ organisations: await listOrganisations(db, res.locals.user.id) });
  });

  router.post("/", async (req, res) => {
    const input = validate(createOrganisationSchema, req.body);
    res.status(201).json({ organisation: await createOrganisation(db, res.locals.user.id, input) });
  });

  router.get("/:slug", requireMembership(db), (_req, res) => {
    res.json({ organisation: res.locals.organisation });
  });

  router.patch("/:slug", requireMembership(db), requirePermission("settings:manage"), async (req, res) => {
    await updateSettings(db, res.locals.organisation.id, validate(settingsSchema, req.body));
    res.status(204).end();
  });

  // Everything below belongs to one organisation and passes the tenant guard once.
  router.use("/:slug", requireMembership(db));
  router.use("/:slug", teamRoutes(db, mailer, inviteLimit));
  router.get("/:slug/plan", requirePermission("settings:manage"), async (_req, res) => {
    res.json({ plan: await planUsage(db, res.locals.organisation.id) });
  });
  router.use("/:slug/logo", logoRoutes(db, storage));
  router.use("/:slug/jobs", jobRoutes(db));
  router.use("/:slug/insights", insightRoutes(db));
  router.use("/:slug/interviews", interviewRoutes(db, mailer, storage));
  router.use("/:slug/offers", approvalRoutes(db));
  router.use("/:slug/applications/:applicationId/offer", offerRoutes(db, mailer));
  router.use("/:slug/applications", applicationRoutes(db, storage, mailer, messageLimit));

  return router;
}
