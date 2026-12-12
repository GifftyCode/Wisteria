import type { RequestHandler } from "express";
import type { memberRole } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";

export type Role = (typeof memberRole.enumValues)[number];

export type Permission = "members:read" | "members:manage" | "owners:manage" | "jobs:read" | "jobs:manage" | "applications:read" | "applications:manage";

const everyone = ["members:read", "jobs:read"] as const;

/** What each role may do. This is the only place that decides. */
const rolePermissions: Record<Role, readonly Permission[]> = {
  owner: [...everyone, "members:manage", "owners:manage", "jobs:manage", "applications:read", "applications:manage"],
  hr_admin: [...everyone, "members:manage", "jobs:manage", "applications:read", "applications:manage"],
  recruiter: [...everyone, "jobs:manage", "applications:read", "applications:manage"],
  hiring_manager: [...everyone, "applications:read"],
  // Interviewers will see only the candidates assigned to them, once interviews exist.
  interviewer: everyone,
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
