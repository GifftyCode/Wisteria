import { Router, type Request } from "express";
import type { Db } from "../../db/client.js";
import { HttpError } from "../../http/errors.js";
import { idParam } from "../../http/params.js";
import { validate } from "../../http/validate.js";
import type { Mailer } from "../../mail/mailer.js";
import { responseSchema } from "../offers/schemas.js";
import { answerOffer } from "../offers/service.js";
import { isTrackerSignature } from "./link.js";
import { trackApplication, withdrawApplication } from "./service.js";

/** Public. Holding the signed link is the only proof needed, so it is checked first. */
export function trackerRoutes(db: Db, mailer: Mailer) {
  const router = Router();

  const applicationFrom = (req: Request) => {
    const id = idParam(req.params.applicationId);
    if (!isTrackerSignature(id, String(req.params.signature))) throw new HttpError(404, "Not found");
    return id;
  };

  router.get("/:applicationId/:signature", async (req, res) => {
    const id = applicationFrom(req);
    res.set("Cache-Control", "no-store").json(await trackApplication(db, id));
  });

  router.post("/:applicationId/:signature/withdraw", async (req, res) => {
    await withdrawApplication(db, applicationFrom(req));
    res.status(204).end();
  });

  router.post("/:applicationId/:signature/offer", async (req, res) => {
    const id = applicationFrom(req);
    await answerOffer(db, mailer, id, validate(responseSchema, req.body));
    res.status(204).end();
  });

  return router;
}
