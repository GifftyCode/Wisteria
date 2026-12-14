import { Router, type RequestHandler } from "express";
import multer, { MulterError } from "multer";
import type { Db } from "../../db/client.js";
import { HttpError } from "../../http/errors.js";
import type { Storage } from "../../storage/storage.js";
import { requirePermission } from "../organisations/permissions.js";
import { maxLogoBytes, removeLogo, saveLogo } from "./service.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxLogoBytes, files: 1, fields: 0, parts: 1 },
}).single("logo");

const readImage: RequestHandler = (req, res, next) => {
  upload(req, res, (error: unknown) => {
    if (!error) return next();
    if (error instanceof MulterError && error.code === "LIMIT_FILE_SIZE") {
      return next(new HttpError(413, "Please check the highlighted fields", { logo: ["Keep the logo under 1 MB"] }));
    }
    next(new HttpError(400, "That file could not be read"));
  });
};

/** Mounted under one organisation, after `requireUser` and `requireMembership`. */
export function logoRoutes(db: Db, storage: Storage) {
  const router = Router({ mergeParams: true });
  // Checked before the upload is read, so others cannot make the server take files.
  router.use(requirePermission("settings:manage"));

  router.post("/", readImage, async (req, res) => {
    await saveLogo(db, storage, res.locals.organisation.id, req.file?.buffer);
    res.status(204).end();
  });

  router.delete("/", async (_req, res) => {
    await removeLogo(db, storage, res.locals.organisation.id);
    res.status(204).end();
  });

  return router;
}
