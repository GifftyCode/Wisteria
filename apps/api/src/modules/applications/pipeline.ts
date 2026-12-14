import { and, asc, eq } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import {
  applicationNotes,
  applications,
  applicationStage,
  applicationStageHistory,
  candidateMessages,
  users,
} from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import { hasOffer } from "../offers/queries.js";
import { closed, dueAfterMove } from "./care.js";

type Stage = (typeof applicationStage.enumValues)[number];

const own = (organisationId: string, id: string) =>
  and(eq(applications.id, id), eq(applications.organisationId, organisationId));

/** Every function here starts by proving the application belongs to the organisation. */
async function assertOwn(db: Db, organisationId: string, id: string) {
  const [found] = await db.select({ id: applications.id }).from(applications).where(own(organisationId, id));
  if (!found) throw new HttpError(404, "Not found");
}

export async function moveApplication(
  db: Pick<Db, "transaction">,
  organisationId: string,
  id: string,
  /** Null when the candidate did it themselves. */
  userId: string | null,
  { from, to }: { from: Stage; to: Stage },
  replyDays: number | null,
) {
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select({
        stage: applications.stage,
        replyDueAt: applications.replyDueAt,
        decisionSharedAt: applications.decisionSharedAt,
      })
      .from(applications)
      .where(own(organisationId, id))
      .for("update");
    if (!current) throw new HttpError(404, "Not found");
    if (current.stage === to) return;
    // The mover was looking at old information, so ask them to look again.
    if (current.stage !== from) throw new HttpError(409, "Someone else has just moved this candidate. Please refresh.");

    // Closing them would quietly strand an offer they are still holding.
    if ((to === "rejected" || to === "withdrawn") && (await hasOffer(tx, id, ["sent"]))) {
      throw new HttpError(409, "Withdraw their offer first");
    }

    const now = new Date();
    await tx
      .update(applications)
      .set({
        stage: to,
        stageChangedAt: now,
        replyDueAt: dueAfterMove(to, current, replyDays, now),
        // Back in the running, so an earlier answer no longer stands.
        ...(!closed.includes(to) && { decisionSharedAt: null }),
      })
      .where(eq(applications.id, id));
    await tx.insert(applicationStageHistory).values({ applicationId: id, fromStage: from, toStage: to, changedBy: userId });
  });
}

export async function applicationActivity(db: Db, organisationId: string, id: string) {
  await assertOwn(db, organisationId, id);
  const [history, notes, messages] = await Promise.all([
    db
      .select({
        id: applicationStageHistory.id,
        fromStage: applicationStageHistory.fromStage,
        toStage: applicationStageHistory.toStage,
        by: users.name,
        createdAt: applicationStageHistory.createdAt,
      })
      .from(applicationStageHistory)
      .leftJoin(users, eq(users.id, applicationStageHistory.changedBy))
      .where(eq(applicationStageHistory.applicationId, id))
      .orderBy(asc(applicationStageHistory.createdAt)),
    db
      .select({
        id: applicationNotes.id,
        body: applicationNotes.body,
        authorId: applicationNotes.authorId,
        author: users.name,
        createdAt: applicationNotes.createdAt,
      })
      .from(applicationNotes)
      .leftJoin(users, eq(users.id, applicationNotes.authorId))
      .where(eq(applicationNotes.applicationId, id))
      .orderBy(asc(applicationNotes.createdAt)),
    db
      .select({
        id: candidateMessages.id,
        subject: candidateMessages.subject,
        body: candidateMessages.body,
        by: users.name,
        createdAt: candidateMessages.createdAt,
      })
      .from(candidateMessages)
      .leftJoin(users, eq(users.id, candidateMessages.sentBy))
      .where(eq(candidateMessages.applicationId, id))
      .orderBy(asc(candidateMessages.createdAt)),
  ]);
  return { history, notes, messages };
}

export async function addNote(db: Db, organisationId: string, id: string, authorId: string, body: string) {
  await assertOwn(db, organisationId, id);
  await db.insert(applicationNotes).values({ applicationId: id, authorId, body });
}

/** People may delete their own notes; those who manage applications may delete any. */
export async function deleteNote(
  db: Db,
  organisationId: string,
  id: string,
  noteId: string,
  actor: { userId: string; canManage: boolean },
) {
  await assertOwn(db, organisationId, id);
  const [note] = await db
    .select({ authorId: applicationNotes.authorId })
    .from(applicationNotes)
    .where(and(eq(applicationNotes.id, noteId), eq(applicationNotes.applicationId, id)));
  if (!note) throw new HttpError(404, "Not found");
  if (note.authorId !== actor.userId && !actor.canManage) {
    throw new HttpError(403, "You can only delete your own notes");
  }
  await db.delete(applicationNotes).where(eq(applicationNotes.id, noteId));
}
