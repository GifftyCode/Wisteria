import { Router, type CookieOptions, type Request, type Response } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import type { Db } from "../../db/client.js";
import { env } from "../../env.js";
import { HttpError } from "../../http/errors.js";
import { validate } from "../../http/validate.js";
import type { Mailer } from "../../mail/mailer.js";
import { resetPassword, sendPasswordReset, sendVerification, verifyEmail } from "./recovery.js";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "./schemas.js";
import { authenticate, register, toPublicUser } from "./service.js";
import { createSession, deleteSession, findSessionUser, sessionLifetimeMs } from "./sessions.js";

export const sessionCookie = "session";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
  path: "/",
};

export type AuthLimits = { login: number; register: number; email: number };

const address = (req: Request) => ipKeyGenerator(req.ip ?? "");

const addressAndEmail = (req: Request) => `${address(req)} ${String(req.body?.email ?? "").trim().toLowerCase()}`;

const limiter = (limit: number, windowMinutes: number, keyGenerator = address, skipSuccessfulRequests = false) =>
  rateLimit({
    limit,
    keyGenerator,
    windowMs: windowMinutes * 60 * 1000,
    skipSuccessfulRequests,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many attempts. Please wait a little and try again." },
  });

// Email delivery never holds up or fails a request.
const inBackground = (task: Promise<unknown>) => void task.catch((error) => console.error(error?.cause ?? error));

export function authRoutes(db: Db, mailer: Mailer, limits: AuthLimits) {
  const router = Router();

  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  async function startSession(req: Request, res: Response, userId: string) {
    // Always issue a new token and retire the old one, so a planted cookie is useless.
    const previous = req.cookies[sessionCookie];
    if (previous) await deleteSession(db, previous);

    const token = await createSession(db, userId, { userAgent: req.get("user-agent"), ipAddress: req.ip });
    res.cookie(sessionCookie, token, { ...cookieOptions, maxAge: sessionLifetimeMs });
  }

  router.post("/register", limiter(limits.register, 60), async (req, res) => {
    const user = await register(db, validate(registerSchema, req.body));
    await startSession(req, res, user.id);
    inBackground(sendVerification(db, mailer, user));
    res.status(201).json({ user: toPublicUser(user) });
  });

  // Only failed attempts count. The tight limit is per account, so guessing at one person's
  // password cannot lock out everyone sharing an address; the wide one slows password spraying.
  const loginLimits = [limiter(limits.login * 10, 15, address, true), limiter(limits.login, 15, addressAndEmail, true)];

  router.post("/login", loginLimits, async (req: Request, res: Response) => {
    const user = await authenticate(db, validate(loginSchema, req.body));
    await startSession(req, res, user.id);
    res.json({ user: toPublicUser(user) });
  });

  router.post("/logout", async (req, res) => {
    const token = req.cookies[sessionCookie];
    if (token) await deleteSession(db, token);
    res.clearCookie(sessionCookie, cookieOptions).status(204).end();
  });

  async function requireUser(req: Request) {
    const token = req.cookies[sessionCookie];
    const user = token ? await findSessionUser(db, token) : null;
    if (!user) throw new HttpError(401, "Please sign in");
    return user;
  }

  router.get("/me", async (req, res) => {
    const user = await requireUser(req);
    res.json({ user: toPublicUser(user) });
  });

  const resendKey = (req: Request) => `${address(req)} ${req.cookies[sessionCookie] ?? ""}`;

  router.post("/verify-email/resend", limiter(limits.email, 60, resendKey), async (req, res) => {
    const user = await requireUser(req);
    inBackground(sendVerification(db, mailer, user));
    res.status(202).end();
  });

  router.post("/verify-email", async (req, res) => {
    await verifyEmail(db, validate(verifyEmailSchema, req.body).token);
    res.status(204).end();
  });

  // Answers the same way, and just as fast, whether or not the account exists.
  router.post("/forgot-password", limiter(limits.email, 60, addressAndEmail), (req, res) => {
    const { email } = validate(forgotPasswordSchema, req.body);
    inBackground(sendPasswordReset(db, mailer, email));
    res.status(202).end();
  });

  router.post("/reset-password", async (req, res) => {
    const { token, password } = validate(resetPasswordSchema, req.body);
    await resetPassword(db, token, password);
    res.clearCookie(sessionCookie, cookieOptions).status(204).end();
  });

  return router;
}
