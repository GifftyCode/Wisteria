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

const uploads = await mkdtemp(path.join(tmpdir(), "tracker-test-"));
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

/** A company with one applicant, and the tracker path that applicant was emailed. */
async function applicant() {
  const agent = request.agent(app);
  const n = ++counter;
  const res = await agent
    .post("/auth/register")
    .send({ name: "Ada Obi", email: `track-owner-${n}@example.com`, password: "a-long-safe-password" });
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, res.body.user.id));
  const { slug, id: organisationId } = (
    await agent
      .post("/organisations")
      .send({ name: "Open Co", size: "1-10", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" })
  ).body.organisation;
  const jobId = (
    await agent.post(`/organisations/${slug}/jobs`).send({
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
  await agent.post(`/organisations/${slug}/jobs/${jobId}/status`).send({ status: "published" });

  const email = `tracked-${n}@example.com`;
  const apply = () =>
    request(app)
      .post(`/careers/${slug}/jobs/${jobId}/apply`)
      .field("name", "Tara Mensah")
      .field("email", email)
      .field("consent", "yes")
      .attach("cv", Buffer.from("%PDF-1.7 cv"), "cv.pdf")
      .expect(202);
  const linkSent = async (count: number) => {
    await vi.waitFor(() => expect(outbox.filter((mail) => mail.to === email)).toHaveLength(count));
    return new URL(outbox.filter((mail) => mail.to === email).at(-1)!.text.match(/http\S+\/track\/\S+/)![0]).pathname;
  };
  await apply();
  const track = await linkSent(1);
  const id = track.split("/")[2]!;
  const url = `/organisations/${slug}/applications/${id}`;
  let stage = "applied";
  const move = async (to: string) => {
    await agent.post(`${url}/stage`).send({ from: stage, to }).expect(204);
    stage = to;
  };
  const sees = async () => (await request(app).get(track).expect(200)).body;
  return { agent, organisationId, url, track, move, sees, apply, linkSent };
}

const message = { lastContactedAt: null, subject: "An update", body: "Thank you for applying." };

describe("the Open Door tracker", () => {
  it("shows progress and the promised date, and nothing private", async () => {
    const person = await applicant();
    const first = await person.sees();
    expect(first).toMatchObject({ jobTitle: "Teacher", step: "received", outcome: null });
    expect(first.replyDueAt).not.toBeNull();
    expect(JSON.stringify(first)).not.toMatch(/Tara|tracked-|@|Ada/);

    await person.move("shortlisted");
    expect((await person.sees()).step).toBe("review");
    await person.move("offer");
    expect((await person.sees()).step).toBe("interview");
  });

  it("never reveals a rejection before the candidate has been told", async () => {
    const person = await applicant();
    await person.move("interview");
    await person.move("on_hold");
    await person.move("rejected");
    expect(await person.sees()).toMatchObject({ step: "interview", outcome: null });

    await person.agent.post(`${person.url}/messages`).send({ ...message, closes: true }).expect(201);
    expect(await person.sees()).toMatchObject({ step: "decision", outcome: "not_going_forward", replyDueAt: null });

    // Reconsidering them takes the answer back.
    await person.move("interview");
    expect(await person.sees()).toMatchObject({ step: "interview", outcome: null });
    expect((await person.sees()).replyDueAt).not.toBeNull();
  });

  it("still owes the answer after an ordinary update to someone rejected", async () => {
    const person = await applicant();
    await person.move("rejected");
    await person.agent.post(`${person.url}/messages`).send(message).expect(201);
    const seen = await person.sees();
    expect(seen.outcome).toBeNull();
    expect(seen.replyDueAt).not.toBeNull();
  });

  it("lets the candidate withdraw, and tells the team", async () => {
    const person = await applicant();
    await request(app).post(`${person.track}/withdraw`).expect(204);
    expect(await person.sees()).toMatchObject({ outcome: "withdrawn", replyDueAt: null });
    const { history } = (await person.agent.get(`${person.url}/activity`)).body;
    expect(history).toMatchObject([{ toStage: "withdrawn", by: null }]);
  });

  it("does not reopen a closed application by withdrawing it", async () => {
    const person = await applicant();
    await person.agent.post(`${person.url}/messages`).send({ ...message, closes: true }).expect(201);
    await request(app).post(`${person.track}/withdraw`).expect(409);
  });

  it("opens only with the exact link", async () => {
    const person = await applicant();
    const other = await applicant();
    const [, , id, signature] = person.track.split("/");
    await request(app).get(`/track/${id}/${other.track.split("/")[3]}`).expect(404);
    await request(app).get(`/track/${id}/${signature}x`).expect(404);
    await request(app).post(`/track/${id}/wrong/withdraw`).expect(404);
  });

  it("sends the same link again to someone who reapplies", async () => {
    const person = await applicant();
    await person.apply();
    expect(await person.linkSent(2)).toBe(person.track);
  });

  it("gives the link only to people who may write to candidates", async () => {
    const person = await applicant();
    const detail = async () => (await person.agent.get(person.url)).body.application.tracker;
    expect((await detail()).url).toContain(person.track);
    await db
      .update(organisationMembers)
      .set({ role: "hiring_manager" })
      .where(eq(organisationMembers.organisationId, person.organisationId));
    expect(await detail()).toMatchObject({ url: null, step: "received" });
  });
});
