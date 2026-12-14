import type { RequestHandler } from "express";
import type { memberRole } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";

export type Role = (typeof memberRole.enumValues)[number];

export type Permission = "members:read" | "members:manage" | "owners:manage" | "jobs:read" | "jobs:manage" | "applications:read" | "applications:manage" | "applications:move" | "settings:manage" | "offers:approve";

const everyone = ["members:read", "jobs:read"] as const;

/** What each role may do. This is the only place that decides. */
const rolePermissions: Record<Role, readonly Permission[]> = {
  owner: [...everyone, "offers:approve", "settings:manage", "members:manage", "owners:manage", "jobs:manage", "applications:read", "applications:manage", "applications:move"],
  hr_admin: [...everyone, "offers:approve", "settings:manage", "members:manage", "jobs:manage", "applications:read", "applications:manage", "applications:move"],
  recruiter: [...everyone, "jobs:manage", "applications:read", "applications:manage", "applications:move"],
  hiring_manager: [...everyone, "applications:read", "applications:move"],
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
