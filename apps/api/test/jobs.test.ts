import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { organisationMembers, users } from "../src/db/schema.js";
import { testDatabaseUrl } from "./database.js";

const { db, pool } = createDb(testDatabaseUrl);
const mailer = { send: async () => {} };
const app = createApp({ db, mailer, authLimits: { login: 1000, register: 1000, email: 1000 } });
afterAll(() => pool.end());

let counter = 0;

async function newCompany({ verified = true } = {}) {
  const agent = request.agent(app);
  const email = `jobs-${++counter}@example.com`;
  const res = await agent.post("/auth/register").send({ name: "Ada Obi", email, password: "a-long-safe-password" });
  const userId: string = res.body.user.id;
  if (verified) await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, userId));
  const created = await agent
    .post("/organisations")
    .send({ name: "Job Co", size: "1-10", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" });
  const { slug, id } = created.body.organisation;
  return { agent, userId, organisationId: id as string, base: `/organisations/${slug}/jobs` };
}

const draft = {
  title: "Frontend Developer",
  employmentType: "full_time",
  workArrangement: "hybrid",
  experienceLevel: "mid",
  currency: "NGN",
  salaryPeriod: "month",
};
const complete = {
  ...draft,
  country: "NG",
  city: "Lagos",
  salaryMin: "600000",
  salaryMax: "900000",
  description: "Build the screens our customers use every day, with care.",
  requirements: ["React", " TypeScript ", "", "React"],
};

type Company = Awaited<ReturnType<typeof newCompany>>;

async function createJob(company: Company, body: object = complete) {
  const res = await company.agent.post(company.base).send(body).expect(201);
  return res.body.job as { id: string };
}

const setStatus = (company: Company, id: string, status: string) =>
  company.agent.post(`${company.base}/${id}/status`).send({ status });

describe("drafts", () => {
  it("can be saved with only the basics", async () => {
    const company = await newCompany();
    const res = await company.agent.post(company.base).send(draft).expect(201);

    expect(res.body.job).toMatchObject({ status: "draft", salaryMin: null, requirements: [], positions: 1 });
  });

  it("tidies up what was typed", async () => {
    const company = await newCompany();
    const res = await company.agent.post(company.base).send(complete).expect(201);

    expect(res.body.job).toMatchObject({ salaryMin: 600000, requirements: ["React", "TypeScript"] });
  });

  it("reads salaries the way people type them", async () => {
    const company = await newCompany();
    const res = await company.agent.post(company.base).send({ ...draft, salaryMin: "600,000", salaryMax: " 900 000 " });
    expect(res.body.job).toMatchObject({ salaryMin: 600000, salaryMax: 900000 });

    // Unreadable amounts are reported, not silently thrown away.
    for (const salaryMax of ["900000e", "1e6", "-5", "12.5"]) {
      const bad = await company.agent.post(company.base).send({ ...draft, salaryMax }).expect(400);
      expect(bad.body.fields).toHaveProperty("salaryMax");
    }
  });

  it("explains which fields are wrong", async () => {
    const company = await newCompany();
    const res = await company.agent
      .post(company.base)
      .send({ ...draft, title: "x", country: "Nigeria!", salaryMin: "lots", closesOn: "31/12/2026" })
      .expect(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(["closesOn", "country", "salaryMin", "title"]);

    const reversed = await company.agent.post(company.base).send({ ...draft, salaryMin: 9, salaryMax: 1 });
    expect(reversed.body.fields).toHaveProperty("salaryMax");
  });
});

describe("publishing", () => {
  it("asks for what is missing", async () => {
    const company = await newCompany();
    const job = await createJob(company, { ...draft, closesOn: "2020-01-01" });

    const res = await setStatus(company, job.id, "published").expect(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(["closesOn", "country", "description", "requirements"]);
  });

  it("publishes, closes and reopens, keeping the first publication date", async () => {
    const company = await newCompany();
    const job = await createJob(company);

    const first = (await setStatus(company, job.id, "published").expect(200)).body.job;
    expect(first.publishedAt).toBeTruthy();
    await setStatus(company, job.id, "closed").expect(200);
    const again = (await setStatus(company, job.id, "published").expect(200)).body.job;
    expect(again.publishedAt).toBe(first.publishedAt);
  });

  it("does not let a live job become incomplete", async () => {
    const company = await newCompany();
    const job = await createJob(company);
    await setStatus(company, job.id, "published");

    await company.agent.put(`${company.base}/${job.id}`).send(draft).expect(400);
    await company.agent.put(`${company.base}/${job.id}`).send({ ...complete, title: "Senior Developer" }).expect(200);
  });

  it("needs a confirmed email", async () => {
    const company = await newCompany({ verified: false });
    const job = await createJob(company);
    await setStatus(company, job.id, "published").expect(403);
  });

  it("deletes drafts but only closes published jobs", async () => {
    const company = await newCompany();
    const unused = await createJob(company);
    const live = await createJob(company);
    await setStatus(company, live.id, "published");

    await company.agent.delete(`${company.base}/${unused.id}`).expect(204);
    await company.agent.delete(`${company.base}/${live.id}`).expect(409);
    // Returning to draft does not make its history disposable.
    await setStatus(company, live.id, "draft").expect(200);
    await company.agent.delete(`${company.base}/${live.id}`).expect(409);
  });
});

describe("who can do what", () => {
  it("lets interviewers read jobs but not change them", async () => {
    const company = await newCompany();
    const job = await createJob(company);
    await db
      .update(organisationMembers)
      .set({ role: "interviewer" })
      .where(eq(organisationMembers.organisationId, company.organisationId));

    await company.agent.get(company.base).expect(200);
    await company.agent.post(company.base).send(draft).expect(403);
    await company.agent.put(`${company.base}/${job.id}`).send(complete).expect(403);
    await setStatus(company, job.id, "published").expect(403);
    await company.agent.delete(`${company.base}/${job.id}`).expect(403);
  });

  it("never exposes one company's jobs to another", async () => {
    const mine = await newCompany();
    const theirs = await newCompany();
    const secret = await createJob(theirs);

    await mine.agent.get(theirs.base).expect(404);
    // Their job id under my own company finds nothing either.
    await mine.agent.get(`${mine.base}/${secret.id}`).expect(404);
    await mine.agent.put(`${mine.base}/${secret.id}`).send(complete).expect(404);
    await setStatus(mine, secret.id, "published").expect(404);
    await mine.agent.delete(`${mine.base}/${secret.id}`).expect(404);
    await mine.agent.get(`${mine.base}/not-an-id`).expect(404);
    expect((await mine.agent.get(mine.base)).body.jobs).toEqual([]);
    await request(app).get(theirs.base).expect(401);
  });
});
