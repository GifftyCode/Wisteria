import type { Request, RequestHandler } from "express";
import type { Db } from "../../db/client.js";
import { HttpError } from "../../http/errors.js";
import { findSessionUser } from "./sessions.js";

export const sessionCookie = "session";

export async function currentUser(db: Db, req: Request) {
  const token = req.cookies[sessionCookie];
  const user = token ? await findSessionUser(db, token) : null;
  if (!user) throw new HttpError(401, "Please sign in");
  return user;
}

/** Rejects anyone who is not signed in; later handlers read `res.locals.user`. */
export function requireUser(db: Db): RequestHandler {
  return async (req, res, next) => {
    res.locals.user = await currentUser(db, req);
    next();
  };
}
