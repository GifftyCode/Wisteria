import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { organisations, users } from "../src/db/schema.js";
import type { PlanKey } from "../src/modules/plans/plans.js";
import { testDatabaseUrl } from "./database.js";

const { db, pool } = createDb(testDatabaseUrl);
const sent: { to: string; text: string }[] = [];
const mailer = { send: async (email: { to: string; text: string }) => void sent.push(email) };
const app = createApp({ db, mailer, authLimits: { login: 1000, register: 1000, email: 1000 } });
afterAll(() => pool.end());

let counter = 0;

async function newPerson() {
  const agent = request.agent(app);
  const email = `plans-${++counter}@example.com`;
  const res = await agent.post("/auth/register").send({ name: "Ada Obi", email, password: "a-long-safe-password" });
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, res.body.user.id));
  return { agent, email };
}

const companyInput = { name: "Plan Co", size: "1-10", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" };

async function newCompany(plan: PlanKey = "trial") {
  const owner = await newPerson();
  const created = await owner.agent.post("/organisations").send(companyInput).expect(201);
  const { slug, id } = created.body.organisation as { slug: string; id: string };
  const set = (values: Partial<typeof organisations.$inferInsert>) =>
    db.update(organisations).set(values).where(eq(organisations.id, id));
  await set({ plan });
  return { ...owner, slug, id, set, base: `/organisations/${slug}` };
}

type Company = Awaited<ReturnType<typeof newCompany>>;

const endTrial = (company: Company) => company.set({ trialEndsAt: new Date(Date.now() - 1000) });

async function createJob(company: Company) {
  const res = await company.agent
    .post(`${company.base}/jobs`)
    .send({
      title: "Frontend Developer",
      employmentType: "full_time",
      workArrangement: "remote",
      experienceLevel: "mid",
      currency: "NGN",
      salaryPeriod: "month",
      description: "Build the screens our customers use every day, with care.",
      requirements: ["React"],
    })
    .expect(201);
  return res.body.job.id as string;
}

const move = (company: Company, id: string, status: string) =>
  company.agent.post(`${company.base}/jobs/${id}/status`).send({ status });

const invite = (company: Company, email: string) =>
  company.agent.post(`${company.base}/invitations`).send({ email, role: "recruiter" });

const tokenFor = (email: string) =>
  /#token=([\w-]+)/.exec([...sent].reverse().find((message) => message.to === email)!.text)![1]!;

describe("active jobs", () => {
  it("stops at the plan's limit, and frees the place when a job is closed", async () => {
    const company = await newCompany();
    const [first, second] = [await createJob(company), await createJob(company)];

    await move(company, first, "published").expect(200);
    const refused = await move(company, second, "published").expect(403);
    expect(refused.body.error).toContain("1 active job");

    await move(company, first, "closed").expect(200);
    await move(company, second, "published").expect(200);
    await move(company, first, "published").expect(403);
  });

  it("gives the last place to only one of two simultaneous requests", async () => {
    const company = await newCompany();
    const ids = [await createJob(company), await createJob(company)];

    const results = await Promise.all(ids.map((id) => move(company, id, "published")));
    expect(results.map((res) => res.status).sort()).toEqual([200, 403]);
  });

  it("has no limit on an unlimited plan", async () => {
    const company = await newCompany("enterprise");
    for (let i = 0; i < 4; i++) await move(company, await createJob(company), "published").expect(200);
  });
});

describe("team members", () => {
  it("counts waiting invitations, but not the same address twice", async () => {
    const company = await newCompany();
    await invite(company, "first@example.com").expect(201);
    await invite(company, "first@example.com").expect(201);

    const refused = await invite(company, "second@example.com").expect(403);
    expect(refused.body.error).toContain("2 team members");
  });

  it("gives the last place to only one of two simultaneous invitations", async () => {
    const company = await newCompany();
    const results = await Promise.all([invite(company, "a@example.com"), invite(company, "b@example.com")]);
    expect(results.map((res) => res.status).sort()).toEqual([201, 403]);
  });

  it("checks again when the invitation is accepted, and keeps the link usable", async () => {
    const company = await newCompany("starter");
    const guest = await newPerson();
    const other = await newPerson();
    await invite(company, guest.email).expect(201);
    await invite(company, other.email).expect(201);
    await other.agent.post("/invitations/accept").send({ token: tokenFor(other.email) }).expect(200);

    // Downgraded while the second invitation was waiting.
    await company.set({ plan: "trial" });
    const token = tokenFor(guest.email);
    await guest.agent.post("/invitations/accept").send({ token }).expect(403);

    await company.set({ plan: "starter" });
    await guest.agent.post("/invitations/accept").send({ token }).expect(200);
  });
});

describe("when the trial ends", () => {
  it("stops publishing and inviting", async () => {
    const company = await newCompany();
    const id = await createJob(company);
    await endTrial(company);

    expect((await move(company, id, "published").expect(403)).body.error).toContain("trial has ended");
    expect((await invite(company, "late@example.com").expect(403)).body.error).toContain("trial has ended");
  });

  it("takes jobs off the careers page until a plan is chosen", async () => {
    const company = await newCompany();
    const id = await createJob(company);
    await move(company, id, "published").expect(200);
    await request(app).get(`/careers/${company.slug}/jobs/${id}`).expect(200);

    await endTrial(company);
    expect((await request(app).get(`/careers/${company.slug}`).expect(200)).body.jobs).toEqual([]);
    await request(app).get(`/careers/${company.slug}/jobs/${id}`).expect(404);

    await company.set({ plan: "starter" });
    await request(app).get(`/careers/${company.slug}/jobs/${id}`).expect(200);
  });

  it("still lets the team see and close their jobs", async () => {
    const company = await newCompany();
    const id = await createJob(company);
    await move(company, id, "published").expect(200);
    await endTrial(company);

    await company.agent.get(`${company.base}/jobs`).expect(200);
    await move(company, id, "closed").expect(200);
  });

  it("is not restarted by creating another workspace", async () => {
    const company = await newCompany();
    await endTrial(company);

    const second = await company.agent.post("/organisations").send(companyInput).expect(201);
    const ends = async (id: string) =>
      (await db.select({ at: organisations.trialEndsAt }).from(organisations).where(eq(organisations.id, id)))[0]!.at;
    expect(await ends(second.body.organisation.id)).toEqual(await ends(company.id));
  });
});

describe("the plan summary", () => {
  it("shows what is used and what is allowed", async () => {
    const company = await newCompany();
    await move(company, await createJob(company), "published").expect(200);
    await invite(company, "waiting@example.com").expect(201);

    const res = await company.agent.get(`${company.base}/plan`).expect(200);
    expect(res.body.plan).toEqual({
      name: "Free trial",
      trial: { over: false, daysLeft: 14 },
      jobs: { used: 1, limit: 1 },
      members: { used: 1, invited: 1, limit: 2 },
    });
  });

  it("is hidden from other companies", async () => {
    const mine = await newCompany();
    const theirs = await newCompany();
    await mine.agent.get(`${theirs.base}/plan`).expect(404);
  });
});
