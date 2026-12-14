import { and, asc, eq, gt, inArray, isNull, or } from "drizzle-orm";
import type { z } from "zod";
import type { Db } from "../../db/client.js";
import {
  applications,
  interviewPanel,
  interviews,
  jobs,
  organisationMembers,
  scorecards,
  users,
} from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import type { Mailer } from "../../mail/mailer.js";
import type { Storage } from "../../storage/storage.js";
import { closed } from "../applications/care.js";
import { alias, isHidden, redact } from "../applications/fair-review.js";
import { moveApplication } from "../applications/pipeline.js";
import { identify } from "../applications/service.js";
import { panelEmail } from "./emails.js";
import type { scheduleSchema, scorecardSchema } from "./schemas.js";
import { fromZoned } from "./time.js";

type Organisation = {
  id: string;
  name: string;
  timeZone: string;
  fairReview: boolean;
  replyDays: number | null;
};

/** `seesEverything` is true for people who may read applications. Others see only their own panels. */
type Viewer = { userId: string; seesEverything: boolean };

const when = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, dateStyle: "medium", timeStyle: "short" }).format(date);

const notify = (mailer: Mailer, emails: Parameters<Mailer["send"]>[0][]) =>
  emails.forEach((email) => void mailer.send(email).catch((error) => console.error(error)));

export async function scheduleInterview(
  db: Db,
  mailer: Mailer,
  organisation: Organisation,
  applicationId: string,
  userId: string,
  { startsAt: local, interviewerIds, ...details }: z.output<typeof scheduleSchema>,
) {
  const [application] = await db
    .select({ stage: applications.stage, requirements: jobs.requirements, jobTitle: jobs.title })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(and(eq(applications.id, applicationId), eq(applications.organisationId, organisation.id)));
  if (!application) throw new HttpError(404, "Not found");
  if (closed.includes(application.stage)) throw new HttpError(409, "This application is closed");
  if (isHidden(organisation, application.stage)) {
    throw new HttpError(409, "Fair Review is on. Shortlist them before arranging an interview.");
  }

  const startsAt = fromZoned(local, organisation.timeZone);
  if (!(startsAt.getTime() > Date.now())) {
    throw new HttpError(400, "Please check the highlighted fields", { startsAt: ["Choose a time in the future"] });
  }

  const ids = [...new Set(interviewerIds)];
  const panel = await db
    .select({ id: users.id, email: users.email })
    .from(organisationMembers)
    .innerJoin(users, eq(users.id, organisationMembers.userId))
    .where(and(eq(organisationMembers.organisationId, organisation.id), inArray(users.id, ids)));
  if (panel.length !== ids.length) {
    throw new HttpError(400, "Please check the highlighted fields", {
      interviewerIds: ["Choose people in your company"],
    });
  }

  const id = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(interviews)
      .values({
        ...details,
        organisationId: organisation.id,
        applicationId,
        startsAt,
        criteria: application.requirements,
        createdBy: userId,
      })
      .returning({ id: interviews.id });
    await tx.insert(interviewPanel).values(ids.map((member) => ({ interviewId: created!.id, userId: member })));
    return created!.id;
  });

  // Arranging an interview puts them at that stage, unless they are already further on.
  if (["applied", "screening", "shortlisted", "assessment", "on_hold"].includes(application.stage)) {
    const move = { from: application.stage, to: "interview" as const };
    await moveApplication(db, organisation.id, applicationId, userId, move, organisation.replyDays);
  }

  const time = when(startsAt, organisation.timeZone);
  notify(
    mailer,
    panel.map((member) => panelEmail(member.email, organisation.name, application.jobTitle, time, id)),
  );
  return id;
}

const columns = {
  id: interviews.id,
  applicationId: interviews.applicationId,
  startsAt: interviews.startsAt,
  durationMinutes: interviews.durationMinutes,
  mode: interviews.mode,
  location: interviews.location,
  status: interviews.status,
};

const panelOf = (db: Db, ids: string[]) =>
  db
    .select({
      interviewId: interviewPanel.interviewId,
      userId: users.id,
      name: users.name,
      sentAt: scorecards.createdAt,
    })
    .from(interviewPanel)
    .innerJoin(users, eq(users.id, interviewPanel.userId))
    .leftJoin(
      scorecards,
      and(eq(scorecards.interviewId, interviewPanel.interviewId), eq(scorecards.userId, interviewPanel.userId)),
    )
    .where(inArray(interviewPanel.interviewId, ids))
    .orderBy(asc(users.name));

export async function applicationInterviews(db: Db, organisationId: string, applicationId: string) {
  const rows = await db
    .select(columns)
    .from(interviews)
    .where(and(eq(interviews.organisationId, organisationId), eq(interviews.applicationId, applicationId)))
    .orderBy(asc(interviews.startsAt));
  const panels = rows.length ? await panelOf(db, rows.map((row) => row.id)) : [];
  return rows.map((row) => ({
    ...row,
    panel: panels
      .filter((member) => member.interviewId === row.id)
      .map(({ userId, name, sentAt }) => ({ userId, name, sent: sentAt !== null })),
  }));
}

/** The signed-in person's interviews that are still ahead, or waiting for their scorecard. */
export async function myInterviews(db: Db, organisation: Organisation, userId: string) {
  const rows = await db
    .select({ ...columns, name: applications.name, stage: applications.stage, jobTitle: jobs.title, sentAt: scorecards.createdAt })
    .from(interviewPanel)
    .innerJoin(interviews, eq(interviews.id, interviewPanel.interviewId))
    .innerJoin(applications, eq(applications.id, interviews.applicationId))
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .leftJoin(scorecards, and(eq(scorecards.interviewId, interviews.id), eq(scorecards.userId, userId)))
    .where(
      and(
        eq(interviewPanel.userId, userId),
        eq(interviews.organisationId, organisation.id),
        eq(interviews.status, "scheduled"),
        or(gt(interviews.startsAt, new Date()), isNull(scorecards.userId)),
      ),
    )
    .orderBy(asc(interviews.startsAt))
    .limit(50);

  return rows.map(({ name, stage, sentAt, ...row }) => ({
    ...row,
    candidate: isHidden(organisation, stage) ? alias(row.applicationId) : name,
    sent: sentAt !== null,
  }));
}

/** The one place that decides who may open an interview. */
async function open(db: Db, organisation: Organisation, id: string, viewer: Viewer) {
  const [row] = await db
    .select({ ...columns, criteria: interviews.criteria, jobTitle: jobs.title, coverLetter: applications.coverLetter })
    .from(interviews)
    .innerJoin(applications, eq(applications.id, interviews.applicationId))
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(and(eq(interviews.id, id), eq(interviews.organisationId, organisation.id)));
  if (!row) throw new HttpError(404, "Not found");

  const panel = await panelOf(db, [id]);
  const onPanel = panel.some((member) => member.userId === viewer.userId);
  // Someone not on the panel learns nothing, not even that the interview exists.
  if (!onPanel && !viewer.seesEverything) throw new HttpError(404, "Not found");
  return { row, panel, onPanel };
}

export async function viewInterview(db: Db, organisation: Organisation, id: string, viewer: Viewer) {
  const { row, panel, onPanel } = await open(db, organisation, id, viewer);
  const person = await identify(db, organisation, row.applicationId);
  const { coverLetter, criteria, ...interview } = row;

  const mine = panel.find((member) => member.userId === viewer.userId);
  // Panel members form their own view before reading anyone else's.
  const locked = onPanel && !mine?.sentAt && row.status === "scheduled";
  const cards = locked
    ? []
    : await db
        .select({
          userId: scorecards.userId,
          name: users.name,
          ratings: scorecards.ratings,
          recommendation: scorecards.recommendation,
          notes: scorecards.notes,
        })
        .from(scorecards)
        .innerJoin(users, eq(users.id, scorecards.userId))
        .where(eq(scorecards.interviewId, id))
        .orderBy(asc(scorecards.createdAt));

  return {
    ...interview,
    applicationId: viewer.seesEverything ? row.applicationId : null,
    candidate: person.hidden ? alias(row.applicationId) : person.name,
    cvAvailable: !person.hidden,
    coverLetter: coverLetter && (person.hidden ? redact(coverLetter, person) : coverLetter),
    criteria,
    panel: panel.map(({ userId, name, sentAt }) => ({ userId, name, sent: sentAt !== null })),
    onPanel,
    locked,
    scorecards: cards,
  };
}

export async function interviewCv(db: Db, storage: Storage, organisation: Organisation, id: string, viewer: Viewer) {
  const { row } = await open(db, organisation, id, viewer);
  // A cancelled interview no longer gives a panel member any reason to hold the CV.
  if (!viewer.seesEverything && row.status !== "scheduled") throw new HttpError(404, "Not found");
  const file = await identify(db, organisation, row.applicationId);
  if (file.hidden) throw new HttpError(403, "The CV file is hidden until this candidate is shortlisted");
  return { name: file.cvName, type: file.type, data: await storage.read(file.key) };
}

export async function sendScorecard(
  db: Db,
  organisation: Organisation,
  id: string,
  viewer: Viewer,
  { scores, ...card }: z.output<typeof scorecardSchema>,
) {
  const { row, onPanel } = await open(db, organisation, id, viewer);
  if (!onPanel) throw new HttpError(403, "Only the panel can score this interview");
  if (row.status !== "scheduled") throw new HttpError(409, "This interview was cancelled");
  if (scores.length !== row.criteria.length) throw new HttpError(400, "Please refresh and try again");

  const ratings = row.criteria.map((criterion, index) => ({ criterion, score: scores[index]! }));
  const saved = await db
    .insert(scorecards)
    .values({ ...card, ratings, interviewId: id, userId: viewer.userId })
    .onConflictDoNothing()
    .returning({ userId: scorecards.userId });
  if (saved.length === 0) throw new HttpError(409, "You have already sent your scorecard");
}

export async function cancelInterview(db: Db, mailer: Mailer, organisation: Organisation, id: string) {
  const [cancelled] = await db
    .update(interviews)
    .set({ status: "cancelled" })
    .where(
      and(eq(interviews.id, id), eq(interviews.organisationId, organisation.id), eq(interviews.status, "scheduled")),
    )
    .returning({ applicationId: interviews.applicationId, startsAt: interviews.startsAt });
  if (!cancelled) throw new HttpError(404, "Not found");

  const [job] = await db
    .select({ title: jobs.title })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(eq(applications.id, cancelled.applicationId));
  const panel = await db
    .select({ email: users.email })
    .from(interviewPanel)
    .innerJoin(users, eq(users.id, interviewPanel.userId))
    .where(eq(interviewPanel.interviewId, id));
  const time = when(cancelled.startsAt, organisation.timeZone);
  notify(
    mailer,
    panel.map((member) => panelEmail(member.email, organisation.name, job!.title, time, id, true)),
  );
}
