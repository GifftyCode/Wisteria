import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { applications, applicationStageHistory, candidates, jobs, offers, organisationMembers } from "../src/db/schema.js";
import { markReplied } from "../src/modules/applications/care.js";
import { medianDays, summarise, type ApplicationFacts } from "../src/modules/insights/summary.js";
import { testDatabaseUrl } from "./database.js";

const { db, pool } = createDb(testDatabaseUrl);
const app = createApp({ db, mailer: { send: async () => {} }, authLimits: { login: 1000, register: 1000, email: 1000 } });
afterAll(() => pool.end());

const day = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * day);

describe("the sums", () => {
  const facts = (over: Partial<ApplicationFacts>): ApplicationFacts => ({
    jobId: "a",
    jobTitle: "Designer",
    stage: "applied",
    appliedAt: ago(20),
    firstRepliedAt: null,
    moves: [],
    offers: [],
    ...over,
  });
  const reached = (list: ApplicationFacts[]) => summarise(list).funnel.map((step) => step.count);

  it("has no averages to show when there is nothing to average", () => {
    expect(summarise([])).toMatchObject({ applications: 0, daysToHire: null, daysToFirstReply: null, jobs: [] });
  });

  it("takes the median, so one slow hire does not distort it", () => {
    expect(medianDays([2 * day, 3 * day, 90 * day])).toBe(3);
    expect(medianDays([2 * day, 3 * day])).toBe(2.5);
  });

  it("counts skipped steps as passed", () => {
    expect(reached([facts({ stage: "offer" })])).toEqual([1, 1, 1, 1, 0]);
  });

  it("remembers how far someone got before they were rejected", () => {
    const moves = [{ from: "interview", to: "rejected", at: ago(1) } as const];
    expect(reached([facts({ stage: "rejected", moves })])).toEqual([1, 1, 1, 0, 0]);
  });

  it("does not count a hire that was undone", () => {
    const moves = [
      { from: "offer", to: "hired", at: ago(5) } as const,
      { from: "hired", to: "offer", at: ago(4) } as const,
    ];
    const summary = summarise([facts({ stage: "offer", moves })]);
    expect(summary.funnel.at(-1)!.count).toBe(0);
    expect(summary.daysToHire).toBeNull();
  });

  it("measures to the most recent hire", () => {
    const moves = [
      { from: "offer", to: "hired", at: ago(15) } as const,
      { from: "hired", to: "offer", at: ago(14) } as const,
      { from: "offer", to: "hired", at: ago(8) } as const,
    ];
    expect(summarise([facts({ stage: "hired", appliedAt: ago(20), moves })]).daysToHire).toBeCloseTo(12, 0);
  });
});

let counter = 0;

async function newCompany() {
  const agent = request.agent(app);
  const email = `insights-${++counter}@example.com`;
  await agent.post("/auth/register").send({ name: "Ada Obi", email, password: "a-long-safe-password" }).expect(201);
  const created = await agent
    .post("/organisations")
    .send({ name: "Insight Co", size: "1-10", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" })
    .expect(201);
  const { slug, id } = created.body.organisation as { slug: string; id: string };
  const [job] = await db
    .insert(jobs)
    .values({
      organisationId: id,
      title: "Designer",
      employmentType: "full_time",
      workArrangement: "remote",
      experienceLevel: "mid",
      currency: "NGN",
      salaryPeriod: "month",
      description: "",
      requirements: [],
      positions: 1,
    })
    .returning();

  async function applicant(values: Partial<typeof applications.$inferInsert> = {}) {
    const [candidate] = await db
      .insert(candidates)
      .values({ organisationId: id, email: `applicant-${++counter}@example.com` })
      .returning();
    const [application] = await db
      .insert(applications)
      .values({
        organisationId: id,
        jobId: job!.id,
        candidateId: candidate!.id,
        name: "Zainab Bello",
        cvKey: "none",
        cvName: "cv.pdf",
        cvType: "application/pdf",
        cvSize: 1,
        consentText: "Yes",
        consentedAt: new Date(),
        ...values,
      })
      .returning();
    return application!.id;
  }

  return { agent, id, applicant, path: `/organisations/${slug}/insights` };
}

describe("the endpoint", () => {
  it("brings applications, moves, replies and offers together", async () => {
    const company = await newCompany();
    const hired = await company.applicant({ stage: "hired", createdAt: ago(10), firstRepliedAt: ago(8) });
    await company.applicant({ createdAt: ago(3) });
    await db.insert(applicationStageHistory).values({ applicationId: hired, fromStage: "offer", toStage: "hired", createdAt: ago(4) });
    await db.insert(offers).values({ applicationId: hired, salary: 1, currency: "NGN", salaryPeriod: "month", expiresOn: "2030-01-01", status: "accepted" });

    const res = await company.agent.get(company.path).expect(200);
    expect(res.body.insights).toMatchObject({
      applications: 2,
      daysToHire: 6,
      daysToFirstReply: 2,
      replied: 1,
      offers: { accepted: 1, declined: 0 },
      jobs: [{ title: "Designer", applications: 2, hired: 1, daysToHire: 6 }],
    });
  });

  it("only counts applications received in the chosen period", async () => {
    const company = await newCompany();
    await company.applicant({ createdAt: ago(5) });
    await company.applicant({ createdAt: ago(60) });

    expect((await company.agent.get(`${company.path}?period=30`)).body.insights.applications).toBe(1);
    expect((await company.agent.get(`${company.path}?period=all`)).body.insights.applications).toBe(2);
    await company.agent.get(`${company.path}?period=forever`).expect(400);
  });

  it("keeps the time of the first reply when the team writes again", async () => {
    const company = await newCompany();
    const id = await company.applicant();
    const reply = { organisationId: company.id, applicationId: id, replyDays: 7 };
    await markReplied(db, { ...reply, lastContactedAt: null });
    const [first] = await db.select().from(applications).where(eq(applications.id, id));
    expect(first!.firstRepliedAt).toBeInstanceOf(Date);

    await markReplied(db, { ...reply, lastContactedAt: first!.lastContactedAt!.toISOString() });
    const [second] = await db.select().from(applications).where(eq(applications.id, id));
    expect(second!.firstRepliedAt).toEqual(first!.firstRepliedAt);
  });

  it("never counts another company's candidates", async () => {
    const mine = await newCompany();
    const theirs = await newCompany();
    await theirs.applicant();

    expect((await mine.agent.get(mine.path)).body.insights.applications).toBe(0);
    await mine.agent.get(theirs.path).expect(404);
  });

  it("is closed to interviewers", async () => {
    const company = await newCompany();
    await db.update(organisationMembers).set({ role: "interviewer" }).where(eq(organisationMembers.organisationId, company.id));
    await company.agent.get(company.path).expect(403);
  });
});
