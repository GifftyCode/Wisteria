import { and, desc, eq } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { jobs, jobStatus } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import { todayIn } from "../../http/formats.js";
import { assertCanPublish } from "../plans/service.js";
import type { JobInput } from "./schemas.js";

type Job = typeof jobs.$inferSelect;
type Status = (typeof jobStatus.enumValues)[number];
type Organisation = { id: string; timeZone: string };

const allowedMoves: Record<Status, Status[]> = {
  draft: ["published"],
  published: ["closed", "draft"],
  closed: ["published"],
};

/** What still has to be filled in before candidates can see a job. */
export function missingForPublishing(job: JobInput, today: string) {
  const missing: Record<string, string[]> = {};
  if (job.description.length < 30) missing.description = ["Describe the role in at least 30 characters"];
  if (job.requirements.length === 0) missing.requirements = ["Add at least one requirement"];
  if (!job.country && job.workArrangement !== "remote") missing.country = ["Choose where this job is based"];
  if (job.closesOn && job.closesOn < today) missing.closesOn = ["The closing date has passed"];
  return missing;
}

function assertPublishable(job: JobInput, organisation: Organisation) {
  const missing = missingForPublishing(job, todayIn(organisation.timeZone));
  if (Object.keys(missing).length > 0) throw new HttpError(400, "A few things are needed before publishing", missing);
}

// Every query is limited to the organisation, so an id from another company finds nothing.
const ownJob = (organisationId: string, id: string) => and(eq(jobs.id, id), eq(jobs.organisationId, organisationId));

export const listJobs = (db: Db, organisationId: string) =>
  db.select().from(jobs).where(eq(jobs.organisationId, organisationId)).orderBy(desc(jobs.createdAt));

export async function findJob(db: Pick<Db, "select">, organisationId: string, id: string): Promise<Job> {
  const [job] = await db.select().from(jobs).where(ownJob(organisationId, id));
  if (!job) throw new HttpError(404, "Not found");
  return job;
}

export async function createJob(db: Db, organisationId: string, userId: string, input: JobInput) {
  const [job] = await db
    .insert(jobs)
    .values({ ...input, organisationId, createdBy: userId })
    .returning();
  return job!;
}

export async function updateJob(db: Db, organisation: Organisation, id: string, input: JobInput) {
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(jobs).where(ownJob(organisation.id, id)).for("update");
    if (!current) throw new HttpError(404, "Not found");
    // A live job must stay complete.
    if (current.status === "published") assertPublishable(input, organisation);
    const [job] = await tx.update(jobs).set(input).where(eq(jobs.id, id)).returning();
    return job!;
  });
}

export async function changeStatus(db: Db, organisation: Organisation, id: string, status: Status) {
  return db.transaction(async (tx) => {
    const [current] = await tx.select().from(jobs).where(ownJob(organisation.id, id)).for("update");
    if (!current) throw new HttpError(404, "Not found");
    if (current.status === status) return current;
    if (!allowedMoves[current.status].includes(status)) {
      throw new HttpError(409, `A ${current.status} job cannot be moved to ${status}`);
    }
    if (status === "published") {
      assertPublishable(current, organisation);
      await assertCanPublish(tx, organisation.id);
    }

    const [job] = await tx
      .update(jobs)
      .set({ status, publishedAt: status === "published" ? (current.publishedAt ?? new Date()) : current.publishedAt })
      .where(eq(jobs.id, id))
      .returning();
    return job!;
  });
}

/** Only jobs that were never published can be deleted; others are closed, to keep their history. */
export async function deleteJob(db: Db, organisationId: string, id: string) {
  const job = await findJob(db, organisationId, id);
  if (job.publishedAt) throw new HttpError(409, "A job that has been published cannot be deleted. Close it instead.");
  await db.delete(jobs).where(ownJob(organisationId, id));
}
