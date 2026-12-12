import { Router } from "express";
import type { Db } from "../../db/client.js";
import type { Mailer } from "../../mail/mailer.js";
import type { Storage } from "../../storage/storage.js";
import { applicationRoutes } from "../applications/routes.js";
import { validate } from "../../http/validate.js";
import { jobRoutes } from "../jobs/routes.js";
import { requireUser } from "../auth/require-user.js";
import { requireMembership } from "./membership.js";
import { createOrganisationSchema } from "./schemas.js";
import { createOrganisation, listOrganisations } from "./service.js";
import { teamRoutes } from "./team-routes.js";

export function organisationRoutes(db: Db, mailer: Mailer, storage: Storage, inviteLimit: number) {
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

  // Everything below belongs to one organisation and passes the tenant guard once.
  router.use("/:slug", requireMembership(db));
  router.use("/:slug", teamRoutes(db, mailer, inviteLimit));
  router.use("/:slug/jobs", jobRoutes(db));
  router.use("/:slug/applications", applicationRoutes(db, storage));

  return router;
}
