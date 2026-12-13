import { and, eq } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { applications, applicationStage, candidateMessages, candidates } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import type { Mailer } from "../../mail/mailer.js";
import { candidateMessageEmail } from "./emails.js";

/**
 * Candidate Care: every applicant has a date by which they are owed a reply.
 * The rules for that date are all here.
 */
type Stage = (typeof applicationStage.enumValues)[number];

/** Nobody is waiting for news once they are hired or have pulled out. */
const settled: Stage[] = ["hired", "withdrawn"];
const closed: Stage[] = [...settled, "rejected"];

export const dueIn = (replyDays: number | null, from: Date) =>
  replyDays === null ? null : new Date(from.getTime() + replyDays * 86_400_000);

/** A rejected person is still owed the news, so only replying clears their date. */
export function dueAfterMove(from: Stage, to: Stage, current: Date | null, replyDays: number | null, now: Date) {
  if (settled.includes(to)) return null;
  // Reopening a closed application starts a fresh promise.
  if (closed.includes(from) && !closed.includes(to)) return current ?? dueIn(replyDays, now);
  return current;
}

/** After hearing from us, people still in the running are promised another update. */
const dueAfterReply = (stage: Stage, replyDays: number | null, now: Date) =>
  closed.includes(stage) ? null : dueIn(replyDays, now);

type Reply = {
  organisationId: string;
  applicationId: string;
  replyDays: number | null;
  /** The last reply the sender could see, so two colleagues cannot both send one. */
  lastContactedAt: string | null;
};

type Transaction = Parameters<Parameters<Db["transaction"]>[0]>[0];

async function lockForReply(tx: Transaction, { organisationId, applicationId, lastContactedAt }: Reply) {
  const [current] = await tx
    .select({
      stage: applications.stage,
      lastContactedAt: applications.lastContactedAt,
      candidateId: applications.candidateId,
    })
    .from(applications)
    .where(and(eq(applications.id, applicationId), eq(applications.organisationId, organisationId)))
    .for("update");
  if (!current) throw new HttpError(404, "Not found");
  if ((current.lastContactedAt?.toISOString() ?? null) !== lastContactedAt) {
    throw new HttpError(409, "Someone else has just replied to this candidate. Please refresh.");
  }
  return current;
}

const recordReply = (tx: Transaction, reply: Reply, stage: Stage, now: Date) =>
  tx
    .update(applications)
    .set({ lastContactedAt: now, replyDueAt: dueAfterReply(stage, reply.replyDays, now) })
    .where(eq(applications.id, reply.applicationId));

/** For replies made another way, such as a phone call. */
export async function markReplied(db: Db, reply: Reply) {
  await db.transaction(async (tx) => {
    const current = await lockForReply(tx, reply);
    await recordReply(tx, reply, current.stage, new Date());
  });
}

export async function sendMessage(
  db: Db,
  mailer: Mailer,
  reply: Reply,
  sender: { id: string; name: string; email: string },
  company: string,
  message: { subject: string; body: string; closes: boolean },
) {
  await db.transaction(async (tx) => {
    const current = await lockForReply(tx, reply);
    const [candidate] = await tx
      .select({ email: candidates.email })
      .from(candidates)
      .where(eq(candidates.id, current.candidateId));

    const now = new Date();
    const { subject, body, closes } = message;
    await tx.insert(candidateMessages).values({ applicationId: reply.applicationId, sentBy: sender.id, subject, body });
    await recordReply(tx, reply, closes ? "rejected" : current.stage, now);
    // Sent inside the transaction, so a failed send leaves no record claiming it went.
    await mailer.send(candidateMessageEmail(candidate!.email, company, subject, body, sender));
  });
}
