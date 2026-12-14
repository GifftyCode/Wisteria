import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { organisationMembers } from "../src/db/schema.js";
import { contrastWithWhite } from "../src/modules/branding/colour.js";
import { localStorage } from "../src/storage/storage.js";
import { testDatabaseUrl } from "./database.js";

const uploads = await mkdtemp(path.join(tmpdir(), "brand-test-"));
const { db, pool } = createDb(testDatabaseUrl);
const app = createApp({
  db,
  mailer: { send: async () => {} },
  storage: localStorage(uploads),
  authLimits: { login: 1000, register: 1000, email: 1000 },
});
afterAll(async () => {
  await pool.end();
  await rm(uploads, { recursive: true, force: true });
});

const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("pixels")]);

let counter = 0;

async function company() {
  const agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ name: "Ada Obi", email: `brand-${++counter}@example.com`, password: "a-long-safe-password" });
  const { slug, id } = (
    await agent
      .post("/organisations")
      .send({ name: "Brand Co", size: "1-10", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" })
  ).body.organisation;
  const publicView = async () => (await request(app).get(`/careers/${slug}`)).body.company;
  return { agent, slug: slug as string, id: id as string, base: `/organisations/${slug}`, publicView };
}

describe("careers page branding", () => {
  it("shows the company's colour, words and logo to the public", async () => {
    const { agent, base, publicView } = await company();
    await agent.patch(base).send({ brandColour: "#0f5c4a", about: "  We teach.  " }).expect(204);
    await agent.post(`${base}/logo`).attach("logo", png, "logo.png").expect(204);

    const seen = await publicView();
    expect(seen).toMatchObject({ brandColour: "#0f5c4a", about: "We teach." });
    expect(seen).not.toHaveProperty("logoKey");
    const logo = await request(app).get(seen.logo).expect(200);
    expect(logo.headers["content-type"]).toBe("image/png");
    expect(logo.body).toEqual(png);
  });

  it("keeps one logo file, and removes it on request", async () => {
    const { agent, base, id, publicView } = await company();
    const files = () => readdir(path.join(uploads, id));
    await agent.post(`${base}/logo`).attach("logo", png, "a.png").expect(204);
    const first = (await publicView()).logo;
    await agent.post(`${base}/logo`).attach("logo", png, "b.png").expect(204);
    expect((await publicView()).logo).not.toBe(first);
    expect(await files()).toHaveLength(1);

    await agent.delete(`${base}/logo`).expect(204);
    expect(await files()).toHaveLength(0);
    expect((await publicView()).logo).toBeNull();
  });

  it("refuses pale colours, other files and large ones", async () => {
    const { agent, base } = await company();
    await agent.patch(base).send({ brandColour: "#ffd400" }).expect(400);
    await agent.patch(base).send({ brandColour: "red; background:url(x)" }).expect(400);
    await agent.post(`${base}/logo`).attach("logo", Buffer.from("<svg onload=alert(1)>"), "logo.png").expect(400);
    await agent.post(`${base}/logo`).attach("logo", Buffer.concat([png, Buffer.alloc(1024 * 1024)]), "big.png").expect(413);
    expect(contrastWithWhite("#000000")).toBeCloseTo(21);
    expect(contrastWithWhite("#62529d")).toBeGreaterThan(4.5);
  });

  it("is only for owners and HR admins of that company", async () => {
    const mine = await company();
    const other = await company();
    await other.agent.post(`${mine.base}/logo`).attach("logo", png, "a.png").expect(404);
    await db
      .update(organisationMembers)
      .set({ role: "recruiter" })
      .where(eq(organisationMembers.organisationId, mine.id));
    await mine.agent.post(`${mine.base}/logo`).attach("logo", png, "a.png").expect(403);
    await mine.agent.delete(`${mine.base}/logo`).expect(403);
  });
});
