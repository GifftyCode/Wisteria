import { Router, type Request, type RequestHandler } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import multer, { MulterError } from "multer";
import type { Db } from "../../db/client.js";
import { HttpError } from "../../http/errors.js";
import { idParam } from "../../http/params.js";
import { validate } from "../../http/validate.js";
import type { Mailer } from "../../mail/mailer.js";
import type { Storage } from "../../storage/storage.js";
import { inspectCv, maxCvBytes } from "./cv.js";
import { applySchema } from "./schemas.js";
import { apply, sendInBackground } from "./service.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxCvBytes, files: 1, fields: 10, fieldSize: 20_000, parts: 11 },
  // Keeps names such as "Résumé.pdf" readable.
  defParamCharset: "utf8",
}).single("cv");

const readForm: RequestHandler = (req, res, next) => {
  upload(req, res, (error: unknown) => {
    if (!error) return next();
    if (error instanceof MulterError && error.code === "LIMIT_FILE_SIZE") {
      return next(new HttpError(413, "Please check the highlighted fields", { cv: ["Your CV must be under 5 MB"] }));
    }
    next(new HttpError(400, "That form could not be read"));
  });
};

/** Runs both checks, so every problem with the form is reported in one go. */
function allOrErrors<A, B>(first: () => A, second: () => B): [A, B] {
  const fields: Record<string, string[]> = {};
  let failure: HttpError | undefined;
  const run = <T>(check: () => T) => {
    try {
      return check();
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      failure = error;
      Object.assign(fields, error.fields);
      return undefined as T;
    }
  };

  const results: [A, B] = [run(first), run(second)];
  if (failure) throw new HttpError(failure.status, failure.message, fields);
  return results;
}

/** The only place strangers can write to the database, so it is limited twice. */
export function applyRoutes(db: Db, storage: Storage, mailer: Mailer, limit: number) {
  const router = Router({ mergeParams: true });

  const limiter = (max: number, keyGenerator: (req: Request) => string) =>
    rateLimit({
      limit: max,
      windowMs: 60 * 60 * 1000,
      keyGenerator,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { error: "Too many applications from here. Please try again later." },
    });
  const address = (req: Request) => ipKeyGenerator(req.ip ?? "");
  const perAddress = limiter(limit * 40, address);
  const perPerson = limiter(limit, (req) => `${address(req)} ${String(req.body?.email ?? "").trim().toLowerCase()}`);

  router.post("/", perAddress, readForm, perPerson, async (req: Request, res) => {
    const target = { slug: String(req.params.slug), jobId: idParam(req.params.jobId) };

    // A field people never see. Bots fill it in, and are told everything went well.
    if (req.body?.website) {
      res.status(202).end();
      return;
    }

    const [details, cv] = allOrErrors(
      () => validate(applySchema, req.body),
      () => inspectCv(req.file),
    );
    sendInBackground(mailer, await apply(db, storage, target, details, cv));
    res.status(202).end();
  });

  return router;
}
