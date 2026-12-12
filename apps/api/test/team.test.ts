import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { invitations, users } from "../src/db/schema.js";
import type { Email } from "../src/mail/mailer.js";
import { testDatabaseUrl } from "./database.js";

const { db, pool } = createDb(testDatabaseUrl);
const outbox: Email[] = [];
const mailer = { send: async (email: Email) => void outbox.push(email) };
const app = createApp({ db, mailer, authLimits: { login: 1000, register: 1000, email: 1000 }, inviteLimit: 1000 });
afterAll(() => pool.end());

const company = { name: "Team Co", size: "11-50", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" };
let counter = 0;

async function signUp(label: string, { verified = true } = {}) {
  const email = `team-${label}-${++counter}@example.com`;
  const agent = request.agent(app);
  const res = await agent.post("/auth/register").send({ name: label, email, password: "a-long-safe-password" });
  const id: string = res.body.user.id;
  if (verified) await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, id));
  return { agent, email, id };
}

async function newCompany(label = "owner") {
  const owner = await signUp(label);
  const res = await owner.agent.post("/organisations").send(company).expect(201);
  const base = `/organisations/${res.body.organisation.slug}`;
  return { owner, base, slug: res.body.organisation.slug as string };
}

const tokenFor = (email: string) =>
  /#token=([\w-]+)/.exec(outbox.filter((m) => m.to === email && m.text.includes("/invite#")).at(-1)!.text)![1]!;

async function join(base: string, inviter: Awaited<ReturnType<typeof signUp>>, role: string) {
  const person = await signUp(role, { verified: false });
  await inviter.agent.post(`${base}/invitations`).send({ email: person.email, role }).expect(201);
  await person.agent.post("/invitations/accept").send({ token: tokenFor(person.email) }).expect(200);
  return person;
}

describe("invitations", () => {
  it("adds the person with the invited role and confirms their email", async () => {
    const { owner, base, slug } = await newCompany();
    const person = await join(base, owner, "recruiter");

    expect((await person.agent.get(base)).body.organisation).toMatchObject({ slug, role: "recruiter" });
    expect((await person.agent.get("/auth/me")).body.user.emailVerified).toBe(true);
    expect((await owner.agent.get(`${base}/invitations`)).body.invitations).toEqual([]);
  });

  it("shows the holder what they are accepting", async () => {
    const { owner, base } = await newCompany();
    await owner.agent.post(`${base}/invitations`).send({ email: "New.Person@example.com", role: "interviewer" });
    const res = await request(app).post("/invitations/preview").send({ token: tokenFor("new.person@example.com") });

    expect(res.body.invitation).toEqual({
      email: "new.person@example.com",
      role: "interviewer",
      company: "Team Co",
      hasAccount: false,
    });
  });

  it("cannot be used by someone with a different email, and stays valid for the right one", async () => {
    const { owner, base } = await newCompany();
    const invited = await signUp("invited");
    const stranger = await signUp("stranger");
    await owner.agent.post(`${base}/invitations`).send({ email: invited.email, role: "recruiter" });
    const token = tokenFor(invited.email);

    await stranger.agent.post("/invitations/accept").send({ token }).expect(403);
    await stranger.agent.get(base).expect(404);
    await invited.agent.post("/invitations/accept").send({ token }).expect(200);
    await invited.agent.post("/invitations/accept").send({ token }).expect(400);
  });

  it("stops working when replaced, cancelled or expired", async () => {
    const { owner, base } = await newCompany();
    const person = await signUp("late");
    const send = () => owner.agent.post(`${base}/invitations`).send({ email: person.email, role: "recruiter" });
    const accept = (token: string) => person.agent.post("/invitations/accept").send({ token });

    await send();
    const first = tokenFor(person.email);
    await send();
    await accept(first).expect(400);

    const second = tokenFor(person.email);
    const [pending] = (await owner.agent.get(`${base}/invitations`)).body.invitations;
    await owner.agent.delete(`${base}/invitations/${pending.id}`).expect(204);
    await accept(second).expect(400);

    await send();
    await db.update(invitations).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(invitations.email, person.email));
    await accept(tokenFor(person.email)).expect(400);
  });

  it("requires a confirmed email and never invites owners", async () => {
    const unverified = await signUp("unverified", { verified: false });
    const created = await unverified.agent.post("/organisations").send(company);
    const base = `/organisations/${created.body.organisation.slug}`;
    await unverified.agent.post(`${base}/invitations`).send({ email: "a@example.com", role: "recruiter" }).expect(403);

    const { owner, base: other } = await newCompany();
    await owner.agent.post(`${other}/invitations`).send({ email: "a@example.com", role: "owner" }).expect(400);
  });
});

describe("roles", () => {
  it("lets only owners and HR admins manage the team", async () => {
    const { owner, base } = await newCompany();
    const recruiter = await join(base, owner, "recruiter");

    await recruiter.agent.get(`${base}/members`).expect(200);
    await recruiter.agent.get(`${base}/invitations`).expect(403);
    await recruiter.agent.post(`${base}/invitations`).send({ email: "x@example.com", role: "hr_admin" }).expect(403);
    await recruiter.agent.patch(`${base}/members/${recruiter.id}`).send({ role: "owner" }).expect(403);
    await recruiter.agent.delete(`${base}/members/${owner.id}`).expect(403);
  });

  it("stops an HR admin from taking over", async () => {
    const { owner, base } = await newCompany();
    const hr = await join(base, owner, "hr_admin");

    await hr.agent.patch(`${base}/members/${hr.id}`).send({ role: "owner" }).expect(403);
    await hr.agent.patch(`${base}/members/${owner.id}`).send({ role: "interviewer" }).expect(403);
    await hr.agent.delete(`${base}/members/${owner.id}`).expect(403);
  });

  it("always keeps at least one owner, even if two leave at once", async () => {
    const { owner, base } = await newCompany();
    await owner.agent.delete(`${base}/members/${owner.id}`).expect(409);
    await owner.agent.patch(`${base}/members/${owner.id}`).send({ role: "recruiter" }).expect(409);

    const second = await join(base, owner, "recruiter");
    await owner.agent.patch(`${base}/members/${second.id}`).send({ role: "owner" }).expect(204);
    const results = await Promise.all([
      owner.agent.delete(`${base}/members/${owner.id}`),
      second.agent.delete(`${base}/members/${second.id}`),
    ]);
    expect(results.map((res) => res.status).sort()).toEqual([204, 409]);
  });

  it("removes access at once and cancels the person's invitations", async () => {
    const { owner, base } = await newCompany();
    const hr = await join(base, owner, "hr_admin");
    await hr.agent.post(`${base}/invitations`).send({ email: "friend@example.com", role: "hr_admin" }).expect(201);
    const token = tokenFor("friend@example.com");

    await owner.agent.delete(`${base}/members/${hr.id}`).expect(204);

    await hr.agent.get(base).expect(404);
    await request(app).post("/invitations/preview").send({ token }).expect(400);
  });
});

describe("keeping teams apart", () => {
  it("cannot reach another company's members or invitations through your own", async () => {
    const mine = await newCompany("mine");
    const theirs = await newCompany("theirs");
    await theirs.owner.agent.post(`${theirs.base}/invitations`).send({ email: "t@example.com", role: "recruiter" });
    const [pending] = (await theirs.owner.agent.get(`${theirs.base}/invitations`)).body.invitations;

    await mine.owner.agent.get(`${theirs.base}/members`).expect(404);
    await mine.owner.agent.get(`${theirs.base}/invitations`).expect(404);
    await mine.owner.agent.patch(`${mine.base}/members/${theirs.owner.id}`).send({ role: "recruiter" }).expect(404);
    await mine.owner.agent.delete(`${mine.base}/members/${theirs.owner.id}`).expect(404);
    await mine.owner.agent.delete(`${mine.base}/invitations/${pending.id}`).expect(404);
    await mine.owner.agent.delete(`${mine.base}/invitations/not-an-id`).expect(404);
    expect((await theirs.owner.agent.get(`${theirs.base}/invitations`)).body.invitations).toHaveLength(1);
  });
});
