import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, isNotNull } from "drizzle-orm";
import type { z } from "zod";
import type { Db } from "../../db/client.js";
import { applications, candidates, jobs } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import type { Mailer } from "../../mail/mailer.js";
import type { Storage } from "../../storage/storage.js";
import { findOpenJob } from "../careers/service.js";
import { dueIn } from "./care.js";
import { trackerLink } from "../tracker/link.js";
import { statusOf } from "../tracker/service.js";
import { consentText } from "./consent.js";
import type { inspectCv } from "./cv.js";
import { alreadyAppliedEmail, applicationReceivedEmail } from "./emails.js";
import type { applySchema } from "./schemas.js";

type Application = z.output<typeof applySchema>;
type Cv = ReturnType<typeof inspectCv>;

/**
 * Saves an application. A repeat application changes nothing and is answered exactly
 * like a new one; only the owner of the email address is told.
 */
export async function apply(
  db: Db,
  storage: Storage,
  target: { slug: string; jobId: string },
  { consent: _consent, email, ...details }: Application,
  cv: Cv,
) {
  const { company, job } = await findOpenJob(db, target.slug, target.jobId);
  const key = `${company.id}/${randomUUID()}.${cv.extension}`;
  await storage.save(key, cv.data);

  try {
    const { id, created } = await db.transaction(async (tx) => {
      // The existing record is never overwritten by a stranger who knows the email address.
      await tx.insert(candidates).values({ organisationId: company.id, email }).onConflictDoNothing();
      const [candidate] = await tx
        .select({ id: candidates.id })
        .from(candidates)
        .where(and(eq(candidates.organisationId, company.id), eq(candidates.email, email)));

      const rows = await tx
        .insert(applications)
        .values({
          ...details,
          organisationId: company.id,
          jobId: job.id,
          candidateId: candidate!.id,
          cvKey: key,
          cvName: cv.name,
          cvType: cv.type,
          cvSize: cv.size,
          consentText: consentText(company.name),
          consentedAt: new Date(),
          replyDueAt: dueIn(company.replyDays, new Date()),
        })
        .onConflictDoNothing()
        .returning({ id: applications.id });
      if (rows[0]) return { id: rows[0].id, created: true };

      const [existing] = await tx
        .select({ id: applications.id })
        .from(applications)
        .where(and(eq(applications.jobId, job.id), eq(applications.candidateId, candidate!.id)));
      return { id: existing!.id, created: false };
    });

    if (!created) await storage.remove(key);
    const template = created ? applicationReceivedEmail : alreadyAppliedEmail;
    return template(email, company.name, job.title, company.replyDays, trackerLink(id));
  } catch (error) {
    await storage.remove(key);
    throw error;
  }
}

export const sendInBackground = (mailer: Mailer, email: Parameters<Mailer["send"]>[0]) =>
  void mailer.send(email).catch((error) => console.error(error));

// Recruiter side. Every query is limited to the organisation.
const summary = {
  id: applications.id,
  jobId: applications.jobId,
  jobTitle: jobs.title,
  name: applications.name,
  email: candidates.email,
  stage: applications.stage,
  stageChangedAt: applications.stageChangedAt,
  createdAt: applications.createdAt,
  replyDueAt: applications.replyDueAt,
  lastContactedAt: applications.lastContactedAt,
};

const detail = {
  ...summary,
  phone: applications.phone,
  link: applications.link,
  coverLetter: applications.coverLetter,
  cvName: applications.cvName,
  cvSize: applications.cvSize,
  consentText: applications.consentText,
  consentedAt: applications.consentedAt,
  decisionSharedAt: applications.decisionSharedAt,
};

/** Newest first, or with `awaitingReply` only those owed a reply, most urgent first. */
export const listApplications = (
  db: Db,
  organisationId: string,
  { jobId, awaitingReply }: { jobId?: string; awaitingReply?: boolean } = {},
) =>
  db
    .select(summary)
    .from(applications)
    .innerJoin(candidates, eq(candidates.id, applications.candidateId))
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(
      and(
        eq(applications.organisationId, organisationId),
        jobId ? eq(applications.jobId, jobId) : undefined,
        awaitingReply ? isNotNull(applications.replyDueAt) : undefined,
      ),
    )
    .orderBy(awaitingReply ? asc(applications.replyDueAt) : desc(applications.createdAt))
    .limit(200);

const own = (organisationId: string, id: string) =>
  and(eq(applications.id, id), eq(applications.organisationId, organisationId));

export async function findApplication(db: Db, organisationId: string, id: string) {
  const [found] = await db
    .select(detail)
    .from(applications)
    .innerJoin(candidates, eq(candidates.id, applications.candidateId))
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(own(organisationId, id));
  if (!found) throw new HttpError(404, "Not found");
  const { decisionSharedAt, ...application } = found;
  return { application, candidateSees: await statusOf(db, { ...application, decisionSharedAt }) };
}

export async function readCv(db: Db, storage: Storage, organisationId: string, id: string) {
  const [file] = await db
    .select({ key: applications.cvKey, name: applications.cvName, type: applications.cvType })
    .from(applications)
    .where(own(organisationId, id));
  if (!file) throw new HttpError(404, "Not found");
  return { ...file, data: await storage.read(file.key) };
}

/** Erases an application and its CV, and the person too if nothing else of theirs remains. */
export async function deleteApplication(db: Db, storage: Storage, organisationId: string, id: string) {
  const removed = await db.transaction(async (tx) => {
    const [row] = await tx
      .delete(applications)
      .where(own(organisationId, id))
      .returning({ key: applications.cvKey, candidateId: applications.candidateId });
    if (!row) throw new HttpError(404, "Not found");

    const [other] = await tx
      .select({ id: applications.id })
      .from(applications)
      .where(eq(applications.candidateId, row.candidateId))
      .limit(1);
    if (!other) await tx.delete(candidates).where(eq(candidates.id, row.candidateId));
    return row;
  });
  await storage.remove(removed.key);
}
