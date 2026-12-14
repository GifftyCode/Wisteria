import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { jobs, users } from "../src/db/schema.js";
import { testDatabaseUrl } from "./database.js";

const { db, pool } = createDb(testDatabaseUrl);
const mailer = { send: async () => {} };
const app = createApp({ db, mailer, authLimits: { login: 1000, register: 1000, email: 1000 } });
afterAll(() => pool.end());

const visitor = () => request(app);
let slug = "";
let otherSlug = "";
const ids: Record<string, string> = {};

async function company(email: string, name: string) {
  const agent = request.agent(app);
  const res = await agent.post("/auth/register").send({ name: "Ada Obi", email, password: "a-long-safe-password" });
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, res.body.user.id));
  const created = await agent
    .post("/organisations")
    .send({ name, size: "1-10", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" });
  return { agent, slug: created.body.organisation.slug as string };
}

beforeAll(async () => {
  const mine = await company("careers@example.com", "Public Co");
  slug = mine.slug;
  otherSlug = (await company("careers-other@example.com", "Other Co")).slug;

  const base = `/organisations/${slug}/jobs`;
  for (const title of ["Open role", "Draft role", "Closed role", "Expired role"]) {
    const res = await mine.agent.post(base).send({
      title,
      employmentType: "full_time",
      workArrangement: "remote",
      experienceLevel: "mid",
      currency: "NGN",
      salaryPeriod: "month",
      description: "A description that is comfortably long enough to publish.",
      requirements: ["Kindness"],
    });
    ids[title] = res.body.job.id;
    if (title !== "Draft role") await mine.agent.post(`${base}/${ids[title]}/status`).send({ status: "published" });
  }
  await mine.agent.post(`${base}/${ids["Closed role"]}/status`).send({ status: "closed" });
  await db.update(jobs).set({ closesOn: "2020-01-01" }).where(eq(jobs.id, ids["Expired role"]!));
});

describe("public careers page", () => {
  it("lists only open roles to anyone", async () => {
    const res = await visitor().get(`/careers/${slug}`).expect(200);

    expect(res.body.company).toEqual({ name: "Public Co", slug, industry: null, country: "NG", replyDays: 7, about: null, brandColour: null, logo: null });
    expect(res.body.jobs.map((job: { title: string }) => job.title)).toEqual(["Open role"]);
  });

  it("never includes private fields", async () => {
    const res = await visitor().get(`/careers/${slug}/jobs/${ids["Open role"]}`).expect(200);
    const fields = Object.keys(res.body.job);
    expect(res.body.consentText).toContain("Public Co");

    for (const secret of ["status", "createdBy", "organisationId", "createdAt", "updatedAt"]) {
      expect(fields).not.toContain(secret);
    }
  });

  it("hides drafts, closed and expired roles even with a direct link", async () => {
    for (const title of ["Draft role", "Closed role", "Expired role"]) {
      await visitor().get(`/careers/${slug}/jobs/${ids[title]}`).expect(404);
    }
  });

  it("does not serve one company's role under another's address", async () => {
    await visitor().get(`/careers/${otherSlug}/jobs/${ids["Open role"]}`).expect(404);
  });

  it("answers 404 for unknown companies and roles", async () => {
    await visitor().get("/careers/nobody").expect(404);
    await visitor().get(`/careers/${slug}/jobs/not-an-id`).expect(404);
  });
});
