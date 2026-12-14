import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { organisationMembers, users } from "../src/db/schema.js";
import type { Email } from "../src/mail/mailer.js";
import { fromZoned } from "../src/modules/interviews/time.js";
import { localStorage } from "../src/storage/storage.js";
import { testDatabaseUrl } from "./database.js";

const uploads = await mkdtemp(path.join(tmpdir(), "interview-test-"));
const { db, pool } = createDb(testDatabaseUrl);
const outbox: Email[] = [];
const app = createApp({
  db,
  mailer: { send: async (email: Email) => void outbox.push(email) },
  storage: localStorage(uploads),
  authLimits: { login: 1000, register: 1000, email: 1000 },
  applyLimit: 1000,
});
afterAll(async () => {
  await pool.end();
  await rm(uploads, { recursive: true, force: true });
});

let counter = 0;

async function person(name: string) {
  const agent = request.agent(app);
  const email = `iv-${++counter}@example.com`;
  const res = await agent.post("/auth/register").send({ name, email, password: "a-long-safe-password" });
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, res.body.user.id));
  return { agent, email, id: res.body.user.id as string };
}

/** A company with an owner, two interviewers and one applicant. */
async function setup() {
  const owner = await person("Ada Obi");
  const { slug, id: organisationId } = (
    await owner.agent
      .post("/organisations")
      .send({ name: "Panel Co", size: "1-10", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" })
  ).body.organisation;
  const join = async (name: string) => {
    const member = await person(name);
    await db.insert(organisationMembers).values({ organisationId, userId: member.id, role: "interviewer" });
    return member;
  };
  const first = await join("Bola Ade");
  const second = await join("Chi Eze");
  const jobId = (
    await owner.agent.post(`/organisations/${slug}/jobs`).send({
      title: "Teacher",
      employmentType: "full_time",
      workArrangement: "remote",
      experienceLevel: "mid",
      currency: "NGN",
      salaryPeriod: "month",
      description: "A description that is comfortably long enough to publish.",
      requirements: ["Patience", "Mathematics"],
    })
  ).body.job.id;
  await owner.agent.post(`/organisations/${slug}/jobs/${jobId}/status`).send({ status: "published" });
  await request(app)
    .post(`/careers/${slug}/jobs/${jobId}/apply`)
    .field("name", "Tara Mensah")
    .field("email", "tara@example.com")
    .field("consent", "yes")
    .attach("cv", Buffer.from("%PDF-1.7 cv"), "cv.pdf")
    .expect(202);

  const base = `/organisations/${slug}`;
  const [{ id }] = (await owner.agent.get(`${base}/applications`)).body.applications;
  const application = `${base}/applications/${id}`;
  const plan = {
    startsAt: "2030-03-04T10:00",
    durationMinutes: 45,
    mode: "video",
    location: "https://meet.example.com/abc",
    interviewerIds: [first.id, second.id],
  };
  const schedule = async () => {
    await owner.agent.post(`${application}/interviews`).send(plan).expect(201);
    const all = (await owner.agent.get(`${application}/interviews`)).body.interviews;
    return `${base}/interviews/${all.at(-1).id}`;
  };
  return { owner, first, second, slug, organisationId, base, application, plan, schedule };
}

const card = { scores: [4, null], recommendation: "yes", notes: "Kind and clear." };

describe("interview times", () => {
  it("reads a clock time in the company's zone", () => {
    expect(fromZoned("2030-03-04T10:00", "Africa/Lagos").toISOString()).toBe("2030-03-04T09:00:00.000Z");
    // Summer time.
    expect(fromZoned("2030-07-01T10:00", "Europe/London").toISOString()).toBe("2030-07-01T09:00:00.000Z");
    expect(fromZoned("2030-01-01T10:00", "America/New_York").toISOString()).toBe("2030-01-01T15:00:00.000Z");
  });
});

describe("interviews", () => {
  it("books the panel, moves the candidate on and tells each interviewer", async () => {
    const world = await setup();
    outbox.length = 0;
    await world.schedule();

    const application = (await world.owner.agent.get(world.application)).body.application;
    expect(application.stage).toBe("interview");
    await vi.waitFor(() => expect(outbox).toHaveLength(2));
    expect(outbox.map((mail) => mail.to).sort()).toEqual([world.first.email, world.second.email].sort());
    expect(outbox[0]!.text).toContain("4 Mar 2030, 10:00");
    expect(outbox[0]!.text + outbox[0]!.subject).not.toContain("Tara");

    const mine = (await world.first.agent.get(`${world.base}/interviews`)).body.interviews;
    expect(mine).toMatchObject([{ candidate: "Tara Mensah", jobTitle: "Teacher", sent: false }]);
  });

  it("gives an interviewer only what the interview needs", async () => {
    const world = await setup();
    const url = await world.schedule();
    const { interview } = (await world.first.agent.get(url)).body;
    expect(interview).toMatchObject({ candidate: "Tara Mensah", applicationId: null, criteria: ["Patience", "Mathematics"] });
    expect(JSON.stringify(interview)).not.toContain("tara@example.com");
    await world.first.agent.get(`${url}/cv`).expect(200);
    await world.first.agent.get(world.application).expect(403);
    await world.first.agent.post(`${url}/cancel`).expect(403);
    await world.first.agent.post(`${world.application}/interviews`).send(world.plan).expect(403);
  });

  it("is closed to members who are not on the panel, and to other companies", async () => {
    const world = await setup();
    const url = await world.schedule();
    const outsider = await person("Out Sider");
    await db
      .insert(organisationMembers)
      .values({ organisationId: world.organisationId, userId: outsider.id, role: "interviewer" });
    await outsider.agent.get(url).expect(404);
    await outsider.agent.get(`${url}/cv`).expect(404);
    await outsider.agent.post(`${url}/scorecard`).send(card).expect(404);

    const other = await setup();
    await other.owner.agent.get(url).expect(404);
    await other.owner.agent.get(url.replace(world.slug, other.slug)).expect(404);
  });

  it("hides colleagues' scorecards until you send your own", async () => {
    const world = await setup();
    const url = await world.schedule();
    await world.first.agent.post(`${url}/scorecard`).send(card).expect(201);

    const before = (await world.second.agent.get(url)).body.interview;
    expect(before).toMatchObject({ locked: true, scorecards: [] });
    await world.second.agent.post(`${url}/scorecard`).send({ ...card, recommendation: "strong_no" }).expect(201);
    const after = (await world.second.agent.get(url)).body.interview;
    expect(after.scorecards).toMatchObject([
      { name: "Bola Ade", recommendation: "yes", ratings: [{ criterion: "Patience", score: 4 }, { score: null }] },
      { name: "Chi Eze", recommendation: "strong_no" },
    ]);
    await world.second.agent.post(`${url}/scorecard`).send(card).expect(409);
    // The owner is not on the panel, so there is nothing to protect them from.
    expect((await world.owner.agent.get(url)).body.interview.scorecards).toHaveLength(2);
    await world.owner.agent.post(`${url}/scorecard`).send(card).expect(403);
  });

  it("checks the time, the panel and the stage", async () => {
    const world = await setup();
    const post = (changes: object) =>
      world.owner.agent.post(`${world.application}/interviews`).send({ ...world.plan, ...changes });
    await post({ startsAt: "2020-01-01T10:00" }).expect(400);
    await post({ interviewerIds: [] }).expect(400);
    const stranger = await person("No Body");
    await post({ interviewerIds: [stranger.id] }).expect(400);

    await world.owner.agent.patch(world.base).send({ fairReview: true }).expect(204);
    await post({}).expect(409);
    await world.owner.agent.patch(world.base).send({ fairReview: false }).expect(204);
    await world.owner.agent.post(`${world.application}/stage`).send({ from: "applied", to: "rejected" }).expect(204);
    await post({}).expect(409);
  });

  it("can be cancelled, which tells the panel and closes it", async () => {
    const world = await setup();
    const url = await world.schedule();
    outbox.length = 0;
    await world.owner.agent.post(`${url}/cancel`).expect(204);
    await vi.waitFor(() => expect(outbox).toHaveLength(2));
    expect(outbox[0]!.subject).toContain("Cancelled");
    expect((await world.first.agent.get(`${world.base}/interviews`)).body.interviews).toEqual([]);
    await world.first.agent.get(`${url}/cv`).expect(404);
    await world.first.agent.post(`${url}/scorecard`).send(card).expect(409);
  });
});
