import { and, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { applications, applicationStage, candidateMessages, candidates } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import type { Mailer } from "../../mail/mailer.js";
import { hasOffer } from "../offers/queries.js";
import { trackerLink } from "../tracker/link.js";
import { candidateMessageEmail } from "./emails.js";

/**
 * Candidate Care: every applicant has a date by which they are owed a reply.
 * The rules for that date are all here.
 */
type Stage = (typeof applicationStage.enumValues)[number];

/** Nobody is waiting for news once they are hired or have pulled out. */
const settled: Stage[] = ["hired", "withdrawn"];
export const closed: Stage[] = [...settled, "rejected"];

export const dueIn = (replyDays: number | null, from: Date) =>
  replyDays === null ? null : new Date(from.getTime() + replyDays * 86_400_000);

/** A rejected person is still owed the news, so only replying clears their date. */
export function dueAfterMove(
  to: Stage,
  { stage: from, replyDueAt, decisionSharedAt }: { stage: Stage; replyDueAt: Date | null; decisionSharedAt: Date | null },
  replyDays: number | null,
  now: Date,
) {
  if (settled.includes(to)) return null;
  // Reopening a closed application starts a fresh promise.
  const reopened = (closed.includes(from) || decisionSharedAt !== null) && !closed.includes(to);
  return reopened ? (replyDueAt ?? dueIn(replyDays, now)) : replyDueAt;
}

/** For an update that records a reply: keeps the existing time if there is one. */
export const firstReplyAt = (now: Date) => sql`coalesce(${applications.firstRepliedAt}, ${now.toISOString()}::timestamptz)`;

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
      decisionSharedAt: applications.decisionSharedAt,
      candidateId: applications.candidateId,
      name: applications.name,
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

/**
 * People still waiting for an answer are promised another update. A `final` reply is
 * the answer itself: nothing more is owed, and their tracker may now show it.
 */
function recordReply(
  tx: Transaction,
  reply: Reply,
  current: Awaited<ReturnType<typeof lockForReply>>,
  final: boolean,
  now: Date,
) {
  const done = final || current.decisionSharedAt !== null || settled.includes(current.stage);
  return tx
    .update(applications)
    .set({
      lastContactedAt: now,
      firstRepliedAt: firstReplyAt(now),
      replyDueAt: done ? null : dueIn(reply.replyDays, now),
      ...(final && { decisionSharedAt: now }),
    })
    .where(eq(applications.id, reply.applicationId));
}

/** For replies made another way, such as a phone call. */
export async function markReplied(db: Db, reply: Reply) {
  await db.transaction(async (tx) => {
    const current = await lockForReply(tx, reply);
    // Replying to someone already rejected means they have now been told.
    await recordReply(tx, reply, current, current.stage === "rejected", new Date());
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
    if (message.closes && (await hasOffer(tx, reply.applicationId, ["sent"]))) {
      throw new HttpError(409, "Withdraw their offer first");
    }
    const [candidate] = await tx
      .select({ email: candidates.email })
      .from(candidates)
      .where(eq(candidates.id, current.candidateId));

    const now = new Date();
    const { closes } = message;
    // The sender may not be able to see the name, so it is filled in here.
    const firstName = current.name.split(" ")[0]!;
    const [subject, body] = [message.subject, message.body].map((text) => text.replaceAll("{name}", () => firstName)) as [
      string,
      string,
    ];
    await tx.insert(candidateMessages).values({ applicationId: reply.applicationId, sentBy: sender.id, subject, body });
    await recordReply(tx, reply, current, closes, now);
    // Sent inside the transaction, so a failed send leaves no record claiming it went.
    await mailer.send(candidateMessageEmail(candidate!.email, company, subject, body, sender, trackerLink(reply.applicationId)));
  });
}
