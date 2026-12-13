import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { applicationNotes, candidates, organisationMembers, users } from "../src/db/schema.js";
import type { Email } from "../src/mail/mailer.js";
import { localStorage } from "../src/storage/storage.js";
import { testDatabaseUrl } from "./database.js";

const uploads = await mkdtemp(path.join(tmpdir(), "cv-test-"));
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

const pdf = Buffer.from("%PDF-1.7\nA very small CV");
let counter = 0;

async function hiringCompany() {
  const agent = request.agent(app);
  const email = `apply-owner-${++counter}@example.com`;
  const res = await agent.post("/auth/register").send({ name: "Ada Obi", email, password: "a-long-safe-password" });
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, res.body.user.id));
  const created = await agent
    .post("/organisations")
    .send({ name: "Hiring Co", size: "1-10", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" });
  const { slug, id } = created.body.organisation;
  const job = await agent.post(`/organisations/${slug}/jobs`).send({
    title: "Teacher",
    employmentType: "full_time",
    workArrangement: "remote",
    experienceLevel: "mid",
    currency: "NGN",
    salaryPeriod: "month",
    description: "A description that is comfortably long enough to publish.",
    requirements: ["Patience"],
  });
  const jobId: string = job.body.job.id;
  await agent.post(`/organisations/${slug}/jobs/${jobId}/status`).send({ status: "published" });
  return {
    agent,
    slug: slug as string,
    organisationId: id as string,
    jobId,
    base: `/organisations/${slug}/applications`,
    applyUrl: `/careers/${slug}/jobs/${jobId}/apply`,
  };
}

type Company = Awaited<ReturnType<typeof hiringCompany>>;

function send(company: Company, fields: Record<string, string> = {}, file: Buffer | null = pdf, name = "cv.pdf") {
  const req = request(app).post(company.applyUrl);
  const values = { name: "Tara Mensah", email: "tara@example.com", consent: "yes", ...fields };
  for (const [key, value] of Object.entries(values)) req.field(key, value);
  if (file) req.attach("cv", file, name);
  return req;
}

const list = async (company: Company) => (await company.agent.get(company.base)).body.applications;
const storedFiles = async (company: Company) =>
  readdir(path.join(uploads, company.organisationId)).catch(() => [] as string[]);

describe("applying", () => {
  it("saves the application, the CV and the consent, and writes to the applicant", async () => {
    const company = await hiringCompany();
    await send(company, { email: "Tara@Example.com", link: "https://tara.example.com" }, pdf, "Résumé.pdf").expect(202);

    const [summary] = await list(company);
    expect(summary).toMatchObject({ name: "Tara Mensah", email: "tara@example.com", stage: "applied" });
    const found = (await company.agent.get(`${company.base}/${summary.id}`)).body.application;
    expect(found).toMatchObject({ cvName: "Résumé.pdf", link: "https://tara.example.com" });
    expect(found.consentText).toContain("Hiring Co");
    expect(found).not.toHaveProperty("cvKey");

    const cv = await company.agent.get(`${company.base}/${summary.id}/cv`).expect(200);
    expect(cv.headers["content-disposition"]).toContain("attachment");
    expect(cv.headers["x-content-type-options"]).toBe("nosniff");
    expect(Buffer.from(cv.body).equals(pdf)).toBe(true);

    await vi.waitFor(() => expect(outbox.at(-1)?.subject).toBe("Your application to Hiring Co"));
  });

  it("answers a repeat the same way, changes nothing and keeps no extra file", async () => {
    const company = await hiringCompany();
    const first = await send(company).expect(202);
    const second = await send(company, { name: "Someone Else", phone: "+234 800 000 0000" }).expect(202);

    expect(second.text).toBe(first.text);
    expect(await list(company)).toMatchObject([{ name: "Tara Mensah" }]);
    expect(await storedFiles(company)).toHaveLength(1);
    await vi.waitFor(() => expect(outbox.at(-1)?.text).toContain("already have your application"));
  });

  it("never puts what the applicant typed into the email", async () => {
    const company = await hiringCompany();
    await send(company, { name: "Visit evil.example now", email: "victim@example.com" }).expect(202);
    await vi.waitFor(() => expect(outbox.at(-1)?.to).toBe("victim@example.com"));
    expect(outbox.at(-1)!.text).not.toContain("evil.example");
  });

  it("explains which fields are wrong", async () => {
    const company = await hiringCompany();
    const res = await send(company, {
      name: "",
      email: "nope",
      phone: "call me",
      link: "javascript:alert(1)",
      consent: "no",
    }).expect(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(["consent", "email", "link", "name", "phone"]);
    expect(await storedFiles(company)).toHaveLength(0);
  });

  it("reports a missing CV together with the other mistakes", async () => {
    const company = await hiringCompany();
    const res = await send(company, { name: "" }, null).expect(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(["cv", "name"]);
  });

  it("accepts only real PDF or Word files of a sensible size", async () => {
    const company = await hiringCompany();
    const html = Buffer.from("<html><script>alert(1)</script></html>");

    await send(company, {}, null).expect(400);
    await send(company, {}, html, "cv.html").expect(400);
    // A disguised file: the name says PDF, the contents do not.
    await send(company, {}, html, "cv.pdf").expect(400);
    await send(company, {}, Buffer.concat([pdf, Buffer.alloc(5 * 1024 * 1024)]), "big.pdf").expect(413);
    expect(await list(company)).toHaveLength(0);

    await send(company, {}, Buffer.from([0x50, 0x4b, 0x03, 0x04, 1, 2]), "cv.DOCX").expect(202);
  });

  it("quietly drops bots that fill the hidden field", async () => {
    const company = await hiringCompany();
    await send(company, { website: "http://spam.example" }).expect(202);
    expect(await list(company)).toHaveLength(0);
  });

  it("refuses roles that are not open", async () => {
    const company = await hiringCompany();
    await company.agent.post(`/organisations/${company.slug}/jobs/${company.jobId}/status`).send({ status: "closed" });
    await send(company).expect(404);
    expect(await storedFiles(company)).toHaveLength(0);
  });
});

describe("who can see applications", () => {
  it("is limited by role", async () => {
    const company = await hiringCompany();
    await send(company).expect(202);
    const [{ id }] = await list(company);
    const become = (role: "hiring_manager" | "interviewer") =>
      db.update(organisationMembers).set({ role }).where(eq(organisationMembers.organisationId, company.organisationId));

    await become("hiring_manager");
    await company.agent.get(`${company.base}/${id}/cv`).expect(200);
    await company.agent.delete(`${company.base}/${id}`).expect(403);

    await become("interviewer");
    await company.agent.get(company.base).expect(403);
    await company.agent.get(`${company.base}/${id}`).expect(403);
    await company.agent.get(`${company.base}/${id}/cv`).expect(403);
  });

  it("never crosses companies", async () => {
    const mine = await hiringCompany();
    const theirs = await hiringCompany();
    await send(theirs).expect(202);
    const [{ id }] = await list(theirs);

    await mine.agent.get(theirs.base).expect(404);
    await mine.agent.get(`${mine.base}/${id}`).expect(404);
    await mine.agent.get(`${mine.base}/${id}/cv`).expect(404);
    await mine.agent.delete(`${mine.base}/${id}`).expect(404);
    expect((await mine.agent.get(`${mine.base}?jobId=${theirs.jobId}`)).body.applications).toEqual([]);
    await request(app).get(`${theirs.base}/${id}/cv`).expect(401);
  });

  it("erases the application, the file and the person on request", async () => {
    const company = await hiringCompany();
    await send(company).expect(202);
    const [{ id }] = await list(company);

    await company.agent.delete(`${company.base}/${id}`).expect(204);

    expect(await list(company)).toEqual([]);
    expect(await storedFiles(company)).toEqual([]);
    expect(await db.select().from(candidates).where(eq(candidates.organisationId, company.organisationId))).toEqual([]);
  });
});

describe("the pipeline", () => {
  async function withApplicant() {
    const company = await hiringCompany();
    await send(company).expect(202);
    const [{ id }] = await list(company);
    const url = `${company.base}/${id}`;
    return {
      company,
      url,
      move: (from: string, to: string) => company.agent.post(`${url}/stage`).send({ from, to }),
      activity: async () => (await company.agent.get(`${url}/activity`)).body,
      become: (role: "hiring_manager" | "interviewer") =>
        db.update(organisationMembers).set({ role }).where(eq(organisationMembers.organisationId, company.organisationId)),
    };
  }

  it("moves a candidate and records who did it", async () => {
    const { move, activity, company } = await withApplicant();
    await move("applied", "shortlisted").expect(204);
    await move("shortlisted", "interview").expect(204);

    expect(await list(company)).toMatchObject([{ stage: "interview" }]);
    expect((await activity()).history).toMatchObject([
      { fromStage: "applied", toStage: "shortlisted", by: "Ada Obi" },
      { fromStage: "shortlisted", toStage: "interview", by: "Ada Obi" },
    ]);
  });

  it("does not let an out-of-date screen overwrite someone else's move", async () => {
    const { move, activity, company } = await withApplicant();
    await move("applied", "rejected").expect(204);
    await move("applied", "offer").expect(409);
    // Asking for where they already are is harmless and not logged twice.
    await move("applied", "rejected").expect(204);

    expect(await list(company)).toMatchObject([{ stage: "rejected" }]);
    expect((await activity()).history).toHaveLength(1);
    await move("rejected", "promoted").expect(400);
  });

  it("keeps private notes, deletable by their author or a manager", async () => {
    const { company, url, activity, become } = await withApplicant();
    await company.agent.post(`${url}/notes`).send({ body: "   " }).expect(400);
    await company.agent.post(`${url}/notes`).send({ body: " Strong portfolio. " }).expect(201);

    const [note] = (await activity()).notes;
    expect(note).toMatchObject({ body: "Strong portfolio.", author: "Ada Obi" });

    // A hiring manager may move and annotate, but not remove a colleague's note.
    await become("hiring_manager");
    await db.update(applicationNotes).set({ authorId: null }).where(eq(applicationNotes.id, note.id));
    await company.agent.delete(`${url}/notes/${note.id}`).expect(403);
    await company.agent.post(`${url}/notes`).send({ body: "Agreed." }).expect(201);
    const mine = (await activity()).notes.find((found: { body: string }) => found.body === "Agreed.");
    await company.agent.delete(`${url}/notes/${mine.id}`).expect(204);
    await company.agent.post(`${url}/stage`).send({ from: "applied", to: "screening" }).expect(204);
  });

  it("is closed to interviewers", async () => {
    const { company, url, move, become } = await withApplicant();
    await become("interviewer");

    await move("applied", "hired").expect(403);
    await company.agent.get(`${url}/activity`).expect(403);
    await company.agent.post(`${url}/notes`).send({ body: "Hi" }).expect(403);
  });

  it("never crosses companies", async () => {
    const theirs = await withApplicant();
    await theirs.company.agent.post(`${theirs.url}/notes`).send({ body: "Secret" });
    const [note] = (await theirs.activity()).notes;
    const mine = await withApplicant();
    const borrowed = theirs.url.replace(theirs.company.slug, mine.company.slug);

    await mine.company.agent.post(`${borrowed}/stage`).send({ from: "applied", to: "hired" }).expect(404);
    await mine.company.agent.get(`${borrowed}/activity`).expect(404);
    await mine.company.agent.post(`${borrowed}/notes`).send({ body: "x" }).expect(404);
    await mine.company.agent.delete(`${borrowed}/notes/${note.id}`).expect(404);
    // Their note id under my own candidate finds nothing.
    await mine.company.agent.delete(`${mine.url}/notes/${note.id}`).expect(404);
    expect((await theirs.activity()).notes).toHaveLength(1);
  });
});
