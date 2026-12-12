import { Router, type Request } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Db } from "../../db/client.js";
import { HttpError } from "../../http/errors.js";
import { validate } from "../../http/validate.js";
import type { Mailer } from "../../mail/mailer.js";
import { cancelInvitation, invite, listInvitations } from "./invitations.js";
import { changeRole, listMembers, removeMember } from "./members.js";
import { requirePermission } from "./permissions.js";
import { changeRoleSchema, inviteSchema } from "./schemas.js";

function id(value: unknown) {
  const result = z.uuid().safeParse(value);
  if (!result.success) throw new HttpError(404, "Not found");
  return result.data;
}

/** Mounted under one organisation, after `requireUser` and `requireMembership`. */
export function teamRoutes(db: Db, mailer: Mailer, inviteLimit: number) {
  const router = Router({ mergeParams: true });

  const inviteLimiter = rateLimit({
    limit: inviteLimit,
    windowMs: 60 * 60 * 1000,
    keyGenerator: (_req: Request, res) => res.locals.user.id,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "You have sent a lot of invitations. Please wait a little." },
  });

  router.get("/members", requirePermission("members:read"), async (_req, res) => {
    res.json({ members: await listMembers(db, res.locals.organisation.id) });
  });

  router.patch("/members/:userId", requirePermission("members:manage"), async (req, res) => {
    const { role } = validate(changeRoleSchema, req.body);
    const actor = { userId: res.locals.user.id, role: res.locals.organisation.role };
    await changeRole(db, res.locals.organisation.id, actor, id(req.params.userId), role);
    res.status(204).end();
  });

  // No permission check here: anyone may remove themselves. The service decides.
  router.delete("/members/:userId", async (req, res) => {
    const actor = { userId: res.locals.user.id, role: res.locals.organisation.role };
    await removeMember(db, res.locals.organisation.id, actor, id(req.params.userId));
    res.status(204).end();
  });

  router.get("/invitations", requirePermission("members:manage"), async (_req, res) => {
    res.json({ invitations: await listInvitations(db, res.locals.organisation.id) });
  });

  router.post("/invitations", requirePermission("members:manage"), inviteLimiter, async (req, res) => {
    // Stops freshly made accounts from using invitations to send spam.
    if (!res.locals.user.emailVerifiedAt) {
      throw new HttpError(403, "Please confirm your email before inviting people");
    }
    const input = validate(inviteSchema, req.body);
    await invite(db, mailer, res.locals.organisation, res.locals.user, input);
    res.status(201).end();
  });

  router.delete("/invitations/:invitationId", requirePermission("members:manage"), async (req, res) => {
    await cancelInvitation(db, res.locals.organisation.id, id(req.params.invitationId));
    res.status(204).end();
  });

  return router;
}
