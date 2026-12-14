import { asc, eq } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { applications, applicationStageHistory, jobs, organisations } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import { candidateStatus } from "./status.js";

const historyOf = (db: Db, applicationId: string) =>
  db
    .select({ fromStage: applicationStageHistory.fromStage, toStage: applicationStageHistory.toStage })
    .from(applicationStageHistory)
    .where(eq(applicationStageHistory.applicationId, applicationId))
    .orderBy(asc(applicationStageHistory.createdAt));

export const statusOf = async (
  db: Db,
  application: { id: string; stage: Parameters<typeof candidateStatus>[0]; decisionSharedAt: Date | null },
) => candidateStatus(application.stage, application.decisionSharedAt, await historyOf(db, application.id));

/** Only what the candidate needs. No names, notes, internal stages or contact details. */
export async function trackApplication(db: Db, applicationId: string) {
  const [found] = await db
    .select({
      id: applications.id,
      stage: applications.stage,
      decisionSharedAt: applications.decisionSharedAt,
      replyDueAt: applications.replyDueAt,
      appliedAt: applications.createdAt,
      jobTitle: jobs.title,
      company: organisations.name,
      slug: organisations.slug,
      timeZone: organisations.timeZone,
    })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .innerJoin(organisations, eq(organisations.id, applications.organisationId))
    .where(eq(applications.id, applicationId));
  if (!found) throw new HttpError(404, "Not found");

  const status = await statusOf(db, found);
  return {
    company: { name: found.company, slug: found.slug },
    jobTitle: found.jobTitle,
    appliedAt: found.appliedAt,
    timeZone: found.timeZone,
    replyDueAt: status.outcome ? null : found.replyDueAt,
    ...status,
  };
}

export async function withdrawApplication(db: Db, applicationId: string) {
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select({ stage: applications.stage, decisionSharedAt: applications.decisionSharedAt })
      .from(applications)
      .where(eq(applications.id, applicationId))
      .for("update");
    if (!current) throw new HttpError(404, "Not found");
    if (current.stage === "withdrawn") return;
    if (current.stage === "hired" || current.decisionSharedAt) {
      throw new HttpError(409, "This application is already closed");
    }

    await tx
      .update(applications)
      .set({ stage: "withdrawn", stageChangedAt: new Date(), replyDueAt: null })
      .where(eq(applications.id, applicationId));
    // No `changedBy`: nobody on the team did this.
    await tx
      .insert(applicationStageHistory)
      .values({ applicationId, fromStage: current.stage, toStage: "withdrawn" });
  });
}
