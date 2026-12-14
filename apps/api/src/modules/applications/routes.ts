import { Router, type Request } from "express";
import { rateLimit } from "express-rate-limit";
import type { Db } from "../../db/client.js";
import { idParam } from "../../http/params.js";
import { HttpError } from "../../http/errors.js";
import { validate } from "../../http/validate.js";
import type { Mailer } from "../../mail/mailer.js";
import type { Storage } from "../../storage/storage.js";
import { scheduleSchema } from "../interviews/schemas.js";
import { applicationInterviews, scheduleInterview } from "../interviews/service.js";
import { can, requirePermission } from "../organisations/permissions.js";
import { hasOffer } from "../offers/queries.js";
import { trackerLink } from "../tracker/link.js";
import { redact } from "./fair-review.js";
import { markReplied, sendMessage } from "./care.js";
import { addNote, applicationActivity, deleteNote, moveApplication } from "./pipeline.js";
import { messageSchema, moveSchema, noteSchema, repliedSchema } from "./schemas.js";
import { deleteApplication, findApplication, identify, listApplications, readCv, readCvText, readEvidence } from "./service.js";

/** Mounted under one organisation, after `requireUser` and `requireMembership`. */
export function applicationRoutes(db: Db, storage: Storage, mailer: Mailer, messageLimit: number) {
  const router = Router({ mergeParams: true });
  const read = requirePermission("applications:read");
  const manage = requirePermission("applications:manage");
  const messageLimiter = rateLimit({
    limit: messageLimit,
    windowMs: 60 * 60 * 1000,
    keyGenerator: (_req: Request, res) => res.locals.user.id,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "You have sent a lot of messages. Please wait a little." },
  });

  router.get("/", read, async (req, res) => {
    const jobId = req.query.jobId === undefined ? undefined : idParam(req.query.jobId);
    const awaitingReply = req.query.awaitingReply === "1";
    res.json({ applications: await listApplications(db, res.locals.organisation, { jobId, awaitingReply }) });
  });

  router.get("/:applicationId", read, async (req, res) => {
    const id = idParam(req.params.applicationId);
    const { application, candidateSees } = await findApplication(db, res.locals.organisation, id);
    // The link acts for the candidate, so only those who may write to them are given it.
    // Once an offer is out, the link can accept it, so it stays with the candidate.
    const mayOpen =
      can(res.locals.organisation.role, "applications:manage") && !(await hasOffer(db, id, ["sent", "accepted"]));
    const url = mayOpen ? trackerLink(application.id) : null;
    res.json({ application: { ...application, tracker: { ...candidateSees, url } } });
  });

  router.get("/:applicationId/cv", read, async (req, res) => {
    const cv = await readCv(db, storage, res.locals.organisation, idParam(req.params.applicationId));
    // Always downloaded, never displayed, so a crafted file cannot run in this site.
    res.attachment(cv.name).set("Content-Type", cv.type).send(cv.data);
  });

  router.get("/:applicationId/cv-text", read, async (req, res) => {
    const id = idParam(req.params.applicationId);
    res.json({ text: await readCvText(db, storage, res.locals.organisation, id) });
  });

  router.get("/:applicationId/evidence", read, async (req, res) => {
    const id = idParam(req.params.applicationId);
    res.json(await readEvidence(db, storage, res.locals.organisation, id));
  });

  router.get("/:applicationId/interviews", read, async (req, res) => {
    const id = idParam(req.params.applicationId);
    res.json({ interviews: await applicationInterviews(db, res.locals.organisation.id, id) });
  });

  router.post("/:applicationId/interviews", manage, async (req, res) => {
    const id = idParam(req.params.applicationId);
    const input = validate(scheduleSchema, req.body);
    await scheduleInterview(db, mailer, res.locals.organisation, id, res.locals.user.id, input);
    res.status(201).end();
  });

  router.delete("/:applicationId", requirePermission("applications:manage"), async (req, res) => {
    await deleteApplication(db, storage, res.locals.organisation.id, idParam(req.params.applicationId));
    res.status(204).end();
  });

  router.post("/:applicationId/stage", requirePermission("applications:move"), async (req, res) => {
    const id = idParam(req.params.applicationId);
    const move = validate(moveSchema, req.body);
    const { id: organisationId, replyDays } = res.locals.organisation;
    await moveApplication(db, organisationId, id, res.locals.user.id, move, replyDays);
    res.status(204).end();
  });

  const replyTo = (req: Request, organisation: { id: string; replyDays: number | null }, lastContactedAt: string | null) => ({
    organisationId: organisation.id,
    applicationId: idParam(req.params.applicationId),
    replyDays: organisation.replyDays,
    lastContactedAt,
  });

  router.post("/:applicationId/messages", manage, messageLimiter, async (req, res) => {
    const sender = res.locals.user;
    // Stops freshly made accounts from using applications to send spam.
    if (!sender.emailVerifiedAt) throw new HttpError(403, "Please confirm your email before writing to candidates");
    const { lastContactedAt, ...message } = validate(messageSchema, req.body);
    const { name } = res.locals.organisation;
    await sendMessage(db, mailer, replyTo(req, res.locals.organisation, lastContactedAt), sender, name, message);
    res.status(201).end();
  });

  router.post("/:applicationId/replied", manage, async (req, res) => {
    const { lastContactedAt } = validate(repliedSchema, req.body);
    await markReplied(db, replyTo(req, res.locals.organisation, lastContactedAt));
    res.status(204).end();
  });

  router.get("/:applicationId/activity", read, async (req, res) => {
    const id = idParam(req.params.applicationId);
    const activity = await applicationActivity(db, res.locals.organisation.id, id);
    const person = await identify(db, res.locals.organisation, id);
    if (!person.hidden) return void res.json(activity);

    // Notes and messages often name the person, so they are hidden in the same way.
    const hide = (text: string) => redact(text, person);
    res.json({
      ...activity,
      notes: activity.notes.map((note) => ({ ...note, body: hide(note.body) })),
      messages: activity.messages.map((sent) => ({ ...sent, subject: hide(sent.subject), body: hide(sent.body) })),
    });
  });

  router.post("/:applicationId/notes", read, async (req, res) => {
    const id = idParam(req.params.applicationId);
    const { body } = validate(noteSchema, req.body);
    await addNote(db, res.locals.organisation.id, id, res.locals.user.id, body);
    res.status(201).end();
  });

  router.delete("/:applicationId/notes/:noteId", read, async (req, res) => {
    const actor = { userId: res.locals.user.id, canManage: can(res.locals.organisation.role, "applications:manage") };
    await deleteNote(db, res.locals.organisation.id, idParam(req.params.applicationId), idParam(req.params.noteId), actor);
    res.status(204).end();
  });

  return router;
}
