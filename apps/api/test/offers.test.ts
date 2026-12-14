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
import { localStorage } from "../src/storage/storage.js";
import { testDatabaseUrl } from "./database.js";

const uploads = await mkdtemp(path.join(tmpdir(), "offer-test-"));
const { db, pool } = createDb(testDatabaseUrl);
const outbox: Email[] = [];
const mailer = { send: async (email: Email) => void outbox.push(email) };
const app = createApp({
  db,
  mailer,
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
  const email = `offer-${++counter}@example.com`;
  const res = await agent.post("/auth/register").send({ name, email, password: "a-long-safe-password" });
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, res.body.user.id));
  return { agent, email, id: res.body.user.id as string };
}

const terms = {
  salary: "450,000",
  currency: "NGN",
  salaryPeriod: "month",
  expiresOn: "2030-01-31",
  terms: "Health cover.",
};

/** A company with an owner, a recruiter and two applicants for one place. */
async function setup() {
  const owner = await person("Ada Obi");
  const { slug, id: organisationId } = (
    await owner.agent
      .post("/organisations")
      .send({ name: "Offer Co", size: "1-10", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" })
  ).body.organisation;
  const recruiter = await person("Rita Eko");
  await db.insert(organisationMembers).values({ organisationId, userId: recruiter.id, role: "recruiter" });
  const jobId = (
    await owner.agent.post(`/organisations/${slug}/jobs`).send({
      title: "Teacher",
      employmentType: "full_time",
      workArrangement: "remote",
      experienceLevel: "mid",
      currency: "NGN",
      salaryPeriod: "month",
      description: "A description that is comfortably long enough to publish.",
      requirements: ["Patience"],
    })
  ).body.job.id;
  await owner.agent.post(`/organisations/${slug}/jobs/${jobId}/status`).send({ status: "published" });

  const base = `/organisations/${slug}`;
  const applicant = async (email: string) => {
    await request(app)
      .post(`/careers/${slug}/jobs/${jobId}/apply`)
      .field("name", "Tara Mensah")
      .field("email", email)
      .field("consent", "yes")
      .attach("cv", Buffer.from("%PDF-1.7 cv"), "cv.pdf")
      .expect(202);
    const all = (await owner.agent.get(`${base}/applications`)).body.applications;
    const { id } = all.find((item: { email: string }) => item.email === email);
    const application = `${base}/applications/${id}`;
    const track = new URL((await owner.agent.get(application)).body.application.tracker.url).pathname;
    return { id, email, application, offer: `${application}/offer`, track };
  };
  const tara = await applicant("tara@example.com");
  const other = await applicant("sam@example.com");

  const read = async () => (await owner.agent.get(tara.offer)).body;
  const seen = async () => (await request(app).get(tara.track)).body;
  /** Saved, approved by the owner and sent. */
  const send = async () => {
    await recruiter.agent.put(tara.offer).send(terms).expect(204);
    await recruiter.agent.post(`${tara.offer}/submit`).expect(204);
    const { offer } = await read();
    await owner.agent.post(`${tara.offer}/approve`).send({ offerId: offer.id }).expect(204);
    await recruiter.agent.post(`${tara.offer}/send`).expect(204);
  };
  const answer = (body: object) => request(app).post(`${tara.track}/offer`).send(body);
  return { owner, recruiter, organisationId, base, tara, other, read, seen, send, answer };
}

describe("preparing an offer", () => {
  it("needs approval before it can be sent, and again after any change", async () => {
    const world = await setup();
    const { recruiter, owner, tara } = world;
    await recruiter.agent.put(tara.offer).send(terms).expect(204);
    await recruiter.agent.post(`${tara.offer}/send`).expect(409);
    outbox.length = 0;
    await recruiter.agent.post(`${tara.offer}/submit`).expect(204);
    await vi.waitFor(() => expect(outbox.map((mail) => mail.to)).toEqual([owner.email]));
    expect((await owner.agent.get(`${world.base}/offers`)).body.offers).toMatchObject([{ name: "Tara Mensah" }]);

    const first = (await world.read()).offer;
    expect(first).toMatchObject({ status: "pending_approval", salary: 450000 });
    await recruiter.agent.post(`${tara.offer}/approve`).send({ offerId: first.id }).expect(403);
    await owner.agent.post(`${tara.offer}/approve`).send({ offerId: first.id }).expect(204);
    await recruiter.agent.put(tara.offer).send({ ...terms, salary: "900,000" }).expect(204);
    expect((await world.read()).offer).toMatchObject({ status: "draft", approvedBy: null });
    await recruiter.agent.post(`${tara.offer}/send`).expect(409);
    // Nothing has reached the candidate.
    expect((await world.seen()).offer).toBeNull();
  });

  it("checks the figures and keeps salaries from hiring managers", async () => {
    const world = await setup();
    const put = (changes: object) => world.recruiter.agent.put(world.tara.offer).send({ ...terms, ...changes });
    await put({ salary: "" }).expect(400);
    await put({ salary: "lots" }).expect(400);
    await put({ expiresOn: "2020-01-01" }).expect(400);

    await db
      .update(organisationMembers)
      .set({ role: "hiring_manager" })
      .where(eq(organisationMembers.userId, world.recruiter.id));
    await world.recruiter.agent.get(world.tara.offer).expect(403);
    const outsider = await setup();
    await outsider.owner.agent.get(world.tara.offer).expect(404);
  });
});

describe("answering an offer", () => {
  it("emails no figures, shows the offer on the tracker and takes the link from the team", async () => {
    const world = await setup();
    outbox.length = 0;
    await world.send();

    const email = outbox.find((mail) => mail.to === world.tara.email)!;
    expect(email.text).toContain("/track/");
    expect(email.text).not.toContain("450");
    expect((await world.seen()).offer).toMatchObject({ status: "sent", salary: 450000, terms: "Health cover." });
    const application = (await world.owner.agent.get(world.tara.application)).body.application;
    expect(application).toMatchObject({ stage: "offer", replyDueAt: null, tracker: { url: null } });
  });

  it("hires on acceptance, tells the team and counts who is still waiting", async () => {
    const world = await setup();
    await world.send();
    await world.answer({ response: "accept" }).expect(400);
    outbox.length = 0;
    await world.answer({ response: "accept", name: "Tara Mensah" }).expect(204);

    expect((await world.read()).offer).toMatchObject({ status: "accepted", signedName: "Tara Mensah" });
    expect((await world.read()).stillWaiting).toBe(1);
    expect(await world.seen()).toMatchObject({ outcome: "hired", offer: { status: "accepted" } });
    await vi.waitFor(() => expect(outbox.map((mail) => mail.to)).toEqual([world.recruiter.email]));
    await world.answer({ response: "decline" }).expect(409);
    const { history } = (await world.owner.agent.get(`${world.tara.application}/activity`)).body;
    expect(history.at(-1)).toMatchObject({ toStage: "hired", by: null });
  });

  it("records a decline and starts the reply promise again", async () => {
    const world = await setup();
    await world.send();
    await world.answer({ response: "decline", reason: "Another offer." }).expect(204);
    expect((await world.read()).offer).toMatchObject({ status: "declined", declineReason: "Another offer." });
    const application = (await world.owner.agent.get(world.tara.application)).body.application;
    expect(application.replyDueAt).not.toBeNull();
    // A new offer can follow.
    await world.recruiter.agent.put(world.tara.offer).send(terms).expect(204);
    expect((await world.read()).offer.status).toBe("draft");
  });

  it("cannot be closed around, and can be withdrawn", async () => {
    const world = await setup();
    await world.send();
    const move = () =>
      world.owner.agent.post(`${world.tara.application}/stage`).send({ from: "offer", to: "rejected" });
    await move().expect(409);
    await world.recruiter.agent.put(world.tara.offer).send(terms).expect(409);
    await world.recruiter.agent.post(`${world.tara.offer}/withdraw`).expect(204);
    expect((await world.seen()).offer.status).toBe("withdrawn");
    await world.answer({ response: "accept", name: "Tara Mensah" }).expect(409);
    await move().expect(204);
  });

  it("is not marked as sent when the email fails", async () => {
    const world = await setup();
    await world.recruiter.agent.put(world.tara.offer).send(terms).expect(204);
    const { offer } = await world.read();
    await world.owner.agent.post(`${world.tara.offer}/approve`).send({ offerId: offer.id }).expect(204);
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const failing = vi.spyOn(mailer, "send").mockRejectedValueOnce(new Error("Mail is down"));
    await world.recruiter.agent.post(`${world.tara.offer}/send`).expect(500);
    failing.mockRestore();
    logged.mockRestore();
    expect((await world.read()).offer.status).toBe("approved");
    expect((await world.owner.agent.get(world.tara.application)).body.application.stage).toBe("applied");
  });
});
