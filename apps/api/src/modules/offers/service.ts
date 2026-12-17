import { and, count, desc, eq, inArray, isNotNull, isNull, ne, notInArray } from "drizzle-orm";
import type { z } from "zod";
import type { Db } from "../../db/client.js";
import {
  applications,
  candidates,
  jobs,
  offers,
  organisationMembers,
  organisations,
  users,
} from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import { todayIn } from "../../http/formats.js";
import type { Mailer } from "../../mail/mailer.js";
import { closed, dueIn, firstReplyAt } from "../applications/care.js";
import { isHidden } from "../applications/fair-review.js";
import { moveApplication } from "../applications/pipeline.js";
import { trackerLink } from "../tracker/link.js";
import { answerEmail, approvalEmail, offerEmail } from "./emails.js";
import type { offerSchema, responseSchema } from "./schemas.js";

type Organisation = {
  id: string;
  name: string;
  timeZone: string;
  fairReview: boolean;
  replyDays: number | null;
};

const open = ["draft", "pending_approval", "approved", "sent"] as const;

async function applicationIn(db: Db, organisationId: string, id: string) {
  const [found] = await db
    .select({
      stage: applications.stage,
      decisionSharedAt: applications.decisionSharedAt,
      jobId: applications.jobId,
      jobTitle: jobs.title,
      positions: jobs.positions,
      email: candidates.email,
    })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .innerJoin(candidates, eq(candidates.id, applications.candidateId))
    .where(and(eq(applications.id, id), eq(applications.organisationId, organisationId)));
  if (!found) throw new HttpError(404, "Not found");
  return found;
}

const latest = async (db: Db, applicationId: string) =>
  (await db.select().from(offers).where(eq(offers.applicationId, applicationId)).orderBy(desc(offers.createdAt)).limit(1))[0];

const changed = () => new HttpError(409, "This offer has changed. Please refresh.");

/** The offer, and once it is accepted and the role is full, who is still owed an answer. */
export async function readOffer(db: Db, organisation: Organisation, applicationId: string) {
  const application = await applicationIn(db, organisation.id, applicationId);
  const offer = (await latest(db, applicationId)) ?? null;
  let stillWaiting = 0;

  if (offer?.status === "accepted") {
    const sameJob = eq(applications.jobId, application.jobId);
    const [hired] = await db
      .select({ total: count() })
      .from(applications)
      .where(and(sameJob, eq(applications.stage, "hired")));
    if (hired!.total >= application.positions) {
      const [waiting] = await db
        .select({ total: count() })
        .from(applications)
        .where(
          and(
            sameJob,
            ne(applications.id, applicationId),
            isNull(applications.decisionSharedAt),
            notInArray(applications.stage, ["hired", "withdrawn"]),
          ),
        );
      stillWaiting = waiting!.total;
    }
  }
  return { offer, stillWaiting, jobId: application.jobId };
}

/** Creates the offer, or replaces one not yet sent. Any change needs approving again. */
export async function saveOffer(
  db: Db,
  organisation: Organisation,
  applicationId: string,
  userId: string,
  input: z.output<typeof offerSchema>,
) {
  const application = await applicationIn(db, organisation.id, applicationId);
  if (closed.includes(application.stage) || application.decisionSharedAt) {
    throw new HttpError(409, "This application is closed");
  }
  if (isHidden(organisation, application.stage)) {
    throw new HttpError(409, "Fair Review is on. Shortlist them before preparing an offer.");
  }
  if (input.expiresOn < todayIn(organisation.timeZone)) {
    throw new HttpError(400, "Please check the highlighted fields", { expiresOn: ["Choose today or later"] });
  }

  const values = { ...input, salary: input.salary!, createdBy: userId, status: "draft" as const };
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select({ id: offers.id, status: offers.status })
      .from(offers)
      .where(and(eq(offers.applicationId, applicationId), inArray(offers.status, [...open])))
      .for("update");
    if (current?.status === "sent") throw new HttpError(409, "Withdraw the offer you sent before changing it");
    if (!current) return void (await tx.insert(offers).values({ ...values, applicationId }));
    await tx
      .update(offers)
      .set({ ...values, approvedBy: null, approvedAt: null })
      .where(eq(offers.id, current.id));
  });
}

export async function submitOffer(db: Db, mailer: Mailer, organisation: Organisation, applicationId: string) {
  const application = await applicationIn(db, organisation.id, applicationId);
  const moved = await db
    .update(offers)
    .set({ status: "pending_approval" })
    .where(and(eq(offers.applicationId, applicationId), eq(offers.status, "draft")))
    .returning({ id: offers.id });
  if (moved.length === 0) throw changed();

  const approvers = await db
    .select({ email: users.email })
    .from(organisationMembers)
    .innerJoin(users, eq(users.id, organisationMembers.userId))
    .where(
      and(
        eq(organisationMembers.organisationId, organisation.id),
        inArray(organisationMembers.role, ["owner", "hr_admin"]),
      ),
    );
  for (const { email } of approvers) {
    const message = approvalEmail(email, organisation.name, application.jobTitle, applicationId);
    void mailer.send(message).catch((error) => console.error(error));
  }
}

export async function approveOffer(
  db: Db,
  organisation: Organisation,
  applicationId: string,
  userId: string,
  offerId: string,
) {
  await applicationIn(db, organisation.id, applicationId);
  // Named by id, so nobody approves terms they have not seen.
  const approved = await db
    .update(offers)
    .set({ status: "approved", approvedBy: userId, approvedAt: new Date() })
    .where(
      and(
        eq(offers.id, offerId),
        eq(offers.applicationId, applicationId),
        inArray(offers.status, ["draft", "pending_approval"]),
      ),
    )
    .returning({ id: offers.id });
  if (approved.length === 0) throw changed();
}

export async function sendOffer(
  db: Db,
  mailer: Mailer,
  organisation: Organisation,
  applicationId: string,
  sender: { id: string; email: string },
) {
  const application = await applicationIn(db, organisation.id, applicationId);
  if (closed.includes(application.stage) || application.decisionSharedAt) {
    throw new HttpError(409, "This application is closed");
  }

  await db.transaction(async (tx) => {
    const now = new Date();
    const [offer] = await tx
      .update(offers)
      .set({ status: "sent", sentAt: now })
      .where(and(eq(offers.applicationId, applicationId), eq(offers.status, "approved")))
      .returning({ expiresOn: offers.expiresOn });
    if (!offer) throw changed();
    if (offer.expiresOn < todayIn(organisation.timeZone)) {
      throw new HttpError(409, "The last day to accept has passed. Change the date and approve it again.");
    }

    if (application.stage !== "offer") {
      const move = { from: application.stage, to: "offer" as const };
      await moveApplication(tx, organisation.id, applicationId, sender.id, move, organisation.replyDays);
    }
    // The next word is theirs, so nothing is owed while they decide.
    await tx
      .update(applications)
      .set({ lastContactedAt: now, firstRepliedAt: firstReplyAt(now), replyDueAt: null })
      .where(eq(applications.id, applicationId));
    // Inside the transaction: if it cannot be sent, the offer is not marked as sent.
    const link = trackerLink(applicationId);
    await mailer.send(offerEmail(application.email, organisation.name, application.jobTitle, link, sender.email));
  });
}

export async function withdrawOffer(db: Db, organisation: Organisation, applicationId: string) {
  await applicationIn(db, organisation.id, applicationId);
  await db.transaction(async (tx) => {
    const [offer] = await tx
      .select({ id: offers.id, status: offers.status })
      .from(offers)
      .where(and(eq(offers.applicationId, applicationId), inArray(offers.status, [...open])))
      .for("update");
    if (!offer) throw changed();
    await tx.update(offers).set({ status: "withdrawn" }).where(eq(offers.id, offer.id));
    // If they had it in hand, they are now owed an explanation.
    if (offer.status === "sent") {
      await tx
        .update(applications)
        .set({ replyDueAt: dueIn(organisation.replyDays, new Date()) })
        .where(eq(applications.id, applicationId));
    }
  });
}

export const offersToApprove = (db: Db, organisation: Organisation) =>
  db
    .select({ applicationId: applications.id, name: applications.name, jobTitle: jobs.title })
    .from(offers)
    .innerJoin(applications, eq(applications.id, offers.applicationId))
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(and(eq(applications.organisationId, organisation.id), eq(offers.status, "pending_approval")))
    .orderBy(offers.createdAt);

// The candidate's side. The signed tracker link has already been checked.

/** The offer as the candidate may see it, or null if none has reached them. */
export async function offerForCandidate(db: Db, applicationId: string, timeZone: string) {
  const [offer] = await db
    .select({
      salary: offers.salary,
      currency: offers.currency,
      salaryPeriod: offers.salaryPeriod,
      startDate: offers.startDate,
      expiresOn: offers.expiresOn,
      terms: offers.terms,
      status: offers.status,
    })
    .from(offers)
    .where(and(eq(offers.applicationId, applicationId), isNotNull(offers.sentAt)))
    .orderBy(desc(offers.sentAt))
    .limit(1);
  if (!offer) return null;
  const expired = offer.status === "sent" && offer.expiresOn < todayIn(timeZone);
  return { ...offer, status: expired ? ("expired" as const) : offer.status };
}

export async function answerOffer(
  db: Db,
  mailer: Mailer,
  applicationId: string,
  { response, name, reason }: z.output<typeof responseSchema>,
) {
  const notice = await db.transaction(async (tx) => {
    const [found] = await tx
      .select({
        stage: applications.stage,
        decisionSharedAt: applications.decisionSharedAt,
        organisationId: applications.organisationId,
        jobTitle: jobs.title,
        company: organisations.name,
        timeZone: organisations.timeZone,
        replyDays: organisations.replyDays,
      })
      .from(applications)
      .innerJoin(jobs, eq(jobs.id, applications.jobId))
      .innerJoin(organisations, eq(organisations.id, applications.organisationId))
      .where(eq(applications.id, applicationId))
      .for("update", { of: applications });
    const [offer] = await tx
      .select({ id: offers.id, expiresOn: offers.expiresOn, createdBy: offers.createdBy })
      .from(offers)
      .where(and(eq(offers.applicationId, applicationId), eq(offers.status, "sent")))
      .for("update");
    if (!found || !offer || closed.includes(found.stage) || found.decisionSharedAt) {
      throw new HttpError(409, "This offer is no longer open");
    }
    if (offer.expiresOn < todayIn(found.timeZone)) throw new HttpError(409, "This offer has expired");

    const accepted = response === "accept";
    const now = new Date();
    await tx
      .update(offers)
      .set({
        status: accepted ? "accepted" : "declined",
        respondedAt: now,
        signedName: accepted ? name : null,
        declineReason: accepted ? null : reason,
      })
      .where(eq(offers.id, offer.id));

    if (accepted) {
      const move = { from: found.stage, to: "hired" as const };
      await moveApplication(tx, found.organisationId, applicationId, null, move, found.replyDays);
    } else {
      await tx
        .update(applications)
        .set({ replyDueAt: dueIn(found.replyDays, now) })
        .where(eq(applications.id, applicationId));
    }

    const [author] = offer.createdBy
      ? await tx.select({ email: users.email }).from(users).where(eq(users.id, offer.createdBy))
      : [];
    return author && answerEmail(author.email, found.company, found.jobTitle, applicationId, accepted);
  });
  if (notice) void mailer.send(notice).catch((error) => console.error(error));
}
