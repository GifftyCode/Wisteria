import { and, eq, gte } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { applications, applicationStageHistory, jobs, offers } from "../../db/schema.js";
import { summarise, type ApplicationFacts } from "./summary.js";

export async function insights(db: Db, organisationId: string, days: number | null) {
  const inScope = and(
    eq(applications.organisationId, organisationId),
    days === null ? undefined : gte(applications.createdAt, new Date(Date.now() - days * 86_400_000)),
  );

  const [rows, moves, offerRows] = await Promise.all([
    db
      .select({
        id: applications.id,
        jobId: applications.jobId,
        jobTitle: jobs.title,
        stage: applications.stage,
        appliedAt: applications.createdAt,
        firstRepliedAt: applications.firstRepliedAt,
      })
      .from(applications)
      .innerJoin(jobs, eq(jobs.id, applications.jobId))
      .where(inScope),
    db
      .select({
        applicationId: applicationStageHistory.applicationId,
        from: applicationStageHistory.fromStage,
        to: applicationStageHistory.toStage,
        at: applicationStageHistory.createdAt,
      })
      .from(applicationStageHistory)
      .innerJoin(applications, eq(applications.id, applicationStageHistory.applicationId))
      .where(inScope),
    db
      .select({ applicationId: offers.applicationId, status: offers.status })
      .from(offers)
      .innerJoin(applications, eq(applications.id, offers.applicationId))
      .where(inScope),
  ]);

  const facts = new Map<string, ApplicationFacts>(rows.map(({ id, ...row }) => [id, { ...row, moves: [], offers: [] }]));
  // An application can arrive between these queries, so a missing one is simply skipped.
  for (const { applicationId, ...move } of moves) facts.get(applicationId)?.moves.push(move);
  for (const offer of offerRows) facts.get(offer.applicationId)?.offers.push(offer.status);
  return summarise([...facts.values()]);
}
