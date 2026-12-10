import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import type { Db } from "./db/client.js";
import { env } from "./env.js";
import { HttpError } from "./http/errors.js";
import { sameOrigin } from "./http/same-origin.js";
import { authRoutes, type AuthLimits } from "./modules/auth/routes.js";

type AppOptions = { db: Db; authLimits?: AuthLimits };

export function createApp({ db, authLimits = { login: 10, register: 20 } }: AppOptions) {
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

  app.use("/auth", authRoutes(db, authLimits));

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
