import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import type { Db } from "./db/client.js";
import { env } from "./env.js";
import { HttpError } from "./http/errors.js";
import { sameOrigin } from "./http/same-origin.js";
import { consoleMailer, type Mailer } from "./mail/mailer.js";
import { applyRoutes } from "./modules/applications/apply-routes.js";
import { authRoutes, type AuthLimits } from "./modules/auth/routes.js";
import { careersRoutes } from "./modules/careers/routes.js";
import { invitationRoutes } from "./modules/organisations/invitation-routes.js";
import { organisationRoutes } from "./modules/organisations/routes.js";
import { trackerRoutes } from "./modules/tracker/routes.js";
import { localStorage, type Storage } from "./storage/storage.js";

type AppOptions = {
  db: Db;
  mailer?: Mailer;
  storage?: Storage;
  authLimits?: AuthLimits;
  inviteLimit?: number;
  /** Messages one person may send to candidates each hour. */
  messageLimit?: number;
  /** Applications one person may send from one address each hour. */
  applyLimit?: number;
};

export function createApp({
  db,
  mailer = consoleMailer(env.NODE_ENV === "production"),
  authLimits = { login: 10, register: 20, email: 3 },
  inviteLimit = 30,
  messageLimit = 100,
  storage = localStorage(env.UPLOAD_DIR),
  applyLimit = 5,
}: AppOptions) {
  const app = express();

  // Needed to see real client addresses behind a load balancer.
  app.set("trust proxy", env.TRUST_PROXY);

  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(sameOrigin(env.WEB_ORIGIN));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/auth", authRoutes(db, mailer, authLimits));
  app.use("/organisations", organisationRoutes(db, mailer, storage, inviteLimit, messageLimit));
  app.use("/invitations", invitationRoutes(db));
  app.use("/careers/:slug/jobs/:jobId/apply", applyRoutes(db, storage, mailer, applyLimit));
  app.use("/careers", careersRoutes(db));
  app.use("/track", trackerRoutes(db));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message, fields: err.fields });
      return;
    }
    // Client errors (such as malformed JSON) keep their status; internals are never leaked.
    const status = typeof err?.status === "number" && err.status < 500 ? err.status : 500;
    // Query errors carry their parameters (emails, hashes), so only the cause is logged.
    if (status === 500) console.error(err?.cause ?? err);
    res.status(status).json({ error: status === 500 ? "Something went wrong" : "Bad request" });
  };
  app.use(onError);

  return app;
}
