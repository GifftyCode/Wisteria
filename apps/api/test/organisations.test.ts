import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { maxOwnedOrganisations, slugify } from "../src/modules/organisations/service.js";
import { testDatabaseUrl } from "./database.js";

const { db, pool } = createDb(testDatabaseUrl);
const mailer = { send: async () => {} };
const app = createApp({ db, mailer, authLimits: { login: 1000, register: 1000, email: 1000 } });
afterAll(() => pool.end());

const company = { name: "Brightpath Ltd", size: "11-50", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" };

async function signUp(email: string) {
  const agent = request.agent(app);
  await agent.post("/auth/register").send({ name: "Ada Obi", email, password: "a-long-safe-password" }).expect(201);
  return agent;
}

describe("creating an organisation", () => {
  it("makes the creator its owner", async () => {
    const agent = await signUp("owner@example.com");
    const res = await agent.post("/organisations").send({ ...company, industry: "  " }).expect(201);

    expect(res.body.organisation).toMatchObject({ name: "Brightpath Ltd", role: "owner", industry: null });
    expect((await agent.get("/organisations")).body.organisations).toHaveLength(1);
  });

  it("gives companies with the same name different addresses", async () => {
    const agent = await signUp("twins@example.com");
    const first = await agent.post("/organisations").send({ ...company, name: "Twin Co" }).expect(201);
    const second = await agent.post("/organisations").send({ ...company, name: "Twin Co" }).expect(201);

    expect(first.body.organisation.slug).toBe("twin-co");
    expect(second.body.organisation.slug).toMatch(/^twin-co-[0-9a-f]{6}$/);
  });

  it("builds a safe address from any name", () => {
    expect(slugify("Café & Söhne GmbH!")).toBe("cafe-sohne-gmbh");
    expect(slugify("株式会社")).toBe("workspace");
  });

  it("explains which fields are wrong", async () => {
    const agent = await signUp("wrong@example.com");
    const res = await agent
      .post("/organisations")
      .send({ name: "x", size: "huge", country: "ZZ1", currency: "ABC", timeZone: "Mars/Base" })
      .expect(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(["country", "currency", "name", "size", "timeZone"]);
  });

  it("uses plain words when fields are missing altogether", async () => {
    const agent = await signUp("empty@example.com");
    const res = await agent.post("/organisations").send({}).expect(400);
    expect(res.body.fields.country).toEqual(["Choose a country"]);
    expect(Object.values(res.body.fields).flat().join()).not.toMatch(/undefined|Invalid input/);
  });

  it("limits how many one person can own, even when requests arrive together", async () => {
    const agent = await signUp("many@example.com");
    const results = await Promise.all(
      Array.from({ length: maxOwnedOrganisations + 3 }, (_, i) =>
        agent.post("/organisations").send({ ...company, name: `Many ${i}` }),
      ),
    );
    expect(results.filter((res) => res.status === 201)).toHaveLength(maxOwnedOrganisations);
    expect(results.filter((res) => res.status === 403)).toHaveLength(3);
  });
});

describe("keeping organisations apart", () => {
  it("never shows one company to another company's user", async () => {
    const alice = await signUp("alice@example.com");
    const bola = await signUp("bola@example.com");
    const a = (await alice.post("/organisations").send({ ...company, name: "Alpha" })).body.organisation;
    const b = (await bola.post("/organisations").send({ ...company, name: "Beta" })).body.organisation;

    await alice.get(`/organisations/${a.slug}`).expect(200);
    // Same answer for a real company that is not yours and one that does not exist.
    const theirs = await alice.get(`/organisations/${b.slug}`).expect(404);
    const nothing = await alice.get("/organisations/no-such-company").expect(404);
    expect(theirs.body).toEqual(nothing.body);

    const listed = (await alice.get("/organisations")).body.organisations;
    expect(listed.map((organisation: { name: string }) => organisation.name)).toEqual(["Alpha"]);
  });

  it("requires sign-in", async () => {
    await request(app).get("/organisations").expect(401);
    await request(app).get("/organisations/alpha").expect(401);
    await request(app).post("/organisations").send(company).expect(401);
  });
});
