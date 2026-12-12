import { Router } from "express";
import type { Db } from "../../db/client.js";
import { validate } from "../../http/validate.js";
import { currentUser } from "../auth/require-user.js";
import { acceptInvitation, previewInvitation } from "./invitations.js";
import { invitationTokenSchema } from "./schemas.js";

/** For the person holding an invitation link, who is not yet a member. */
export function invitationRoutes(db: Db) {
  const router = Router();

  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  // POST keeps the token out of server logs.
  router.post("/preview", async (req, res) => {
    const { token } = validate(invitationTokenSchema, req.body);
    res.json({ invitation: await previewInvitation(db, token) });
  });

  router.post("/accept", async (req, res) => {
    const user = await currentUser(db, req);
    const { token } = validate(invitationTokenSchema, req.body);
    res.json({ organisation: await acceptInvitation(db, user, token) });
  });

  return router;
}
