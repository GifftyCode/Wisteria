import type { RequestHandler } from "express";
import type { memberRole } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";

export type Role = (typeof memberRole.enumValues)[number];

export type Permission = "members:read" | "members:manage" | "owners:manage";

/** What each role may do. This is the only place that decides. */
const rolePermissions: Record<Role, readonly Permission[]> = {
  owner: ["members:read", "members:manage", "owners:manage"],
  hr_admin: ["members:read", "members:manage"],
  recruiter: ["members:read"],
  hiring_manager: ["members:read"],
  interviewer: ["members:read"],
};

export const permissionsFor = (role: Role) => rolePermissions[role];

export const can = (role: Role, permission: Permission) => rolePermissions[role].includes(permission);

/** Use after `requireMembership`. */
export function requirePermission(permission: Permission): RequestHandler {
  return (_req, res, next) => {
    if (!can(res.locals.organisation.role, permission)) {
      throw new HttpError(403, "Your role does not allow that");
    }
    next();
  };
}
