import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { sessions, users } from "../src/db/schema.js";
import { testDatabaseUrl } from "./database.js";

const { db, pool } = createDb(testDatabaseUrl);
const mailer = { send: async () => {} };
const app = createApp({ db, mailer, authLimits: { login: 1000, register: 1000, email: 1000 } });
afterAll(() => pool.end());

const password = "a-long-safe-password";

async function signUp(email: string) {
  const agent = request.agent(app);
  const res = await agent.post("/auth/register").send({ name: "Ada Obi", email, password });
  expect(res.status).toBe(201);
  return { agent, res, user: res.body.user as { id: string }, cookie: res.get("Set-Cookie")![0]!.split(";")[0]! };
}

describe("registration", () => {
  it("creates an account, signs it in and never returns the password", async () => {
    const { agent, res, user } = await signUp("  First@Example.com ");

    expect(res.body.user).toEqual({ id: user.id, name: "Ada Obi", email: "first@example.com", emailVerified: false });
    expect(res.get("Set-Cookie")![0]).toMatch(/HttpOnly; SameSite=Lax/);
    expect((await agent.get("/auth/me")).body.user.email).toBe("first@example.com");
  });

  it("stores only hashes of the password and session token", async () => {
    const { user, cookie } = await signUp("hashes@example.com");
    const [stored] = await db.select().from(users).where(eq(users.id, user.id));
    const [session] = await db.select().from(sessions).where(eq(sessions.userId, user.id));

    expect(stored!.passwordHash).toMatch(/^\$argon2id\$/);
    expect(cookie).not.toContain(session!.tokenHash);
  });

  it("rejects a second account for the same email", async () => {
    await signUp("twice@example.com");
    const res = await request(app).post("/auth/register").send({ name: "B", email: "TWICE@example.com", password });
    expect(res.status).toBe(409);
  });

  it("explains which fields are wrong", async () => {
    const res = await request(app).post("/auth/register").send({ name: "", email: "nope", password: "short" });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(["email", "name", "password"]);
  });
});

describe("signing in and out", () => {
  it("signs in with the right password, whatever the email's capitals", async () => {
    await signUp("login@example.com");
    const res = await request(app).post("/auth/login").send({ email: "LOGIN@example.com", password });
    expect(res.status).toBe(200);
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    await signUp("known@example.com");
    const wrong = await request(app).post("/auth/login").send({ email: "known@example.com", password: "wrong" });
    const unknown = await request(app).post("/auth/login").send({ email: "nobody@example.com", password: "wrong" });

    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it("ends the session on logout, so the old cookie cannot be reused", async () => {
    const { agent, cookie } = await signUp("logout@example.com");
    expect((await agent.post("/auth/logout")).status).toBe(204);
    expect((await request(app).get("/auth/me").set("Cookie", cookie)).status).toBe(401);
  });

  it("replaces the previous session when signing in again", async () => {
    const { agent, cookie } = await signUp("rotate@example.com");
    await agent.post("/auth/login").send({ email: "rotate@example.com", password });
    expect((await request(app).get("/auth/me").set("Cookie", cookie)).status).toBe(401);
    expect((await agent.get("/auth/me")).status).toBe(200);
  });
});

describe("protection", () => {
  it("rejects visitors without a session", async () => {
    expect((await request(app).get("/auth/me")).status).toBe(401);
    expect((await request(app).get("/auth/me").set("Cookie", "session=made-up")).status).toBe(401);
  });

  it("rejects expired sessions", async () => {
    const { agent, user } = await signUp("expired@example.com");
    await db.update(sessions).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(sessions.userId, user.id));
    expect((await agent.get("/auth/me")).status).toBe(401);
  });

  it("locks out suspended accounts, including ones already signed in", async () => {
    const { agent, user } = await signUp("suspended@example.com");
    await db.update(users).set({ status: "suspended" }).where(eq(users.id, user.id));

    expect((await agent.get("/auth/me")).status).toBe(401);
    const res = await request(app).post("/auth/login").send({ email: "suspended@example.com", password });
    expect(res.status).toBe(403);
  });

  it("blocks changes requested by another website", async () => {
    const res = await request(app).post("/auth/logout").set("Origin", "https://evil.example");
    expect(res.status).toBe(403);
  });

  it("slows down repeated failed sign-ins", async () => {
    const limited = createApp({ db, mailer, authLimits: { login: 2, register: 5, email: 5 } });
    const attempt = () => request(limited).post("/auth/login").send({ email: "x@example.com", password: "wrong" });

    expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
  });

  it("does not lock out other accounts when one is being guessed", async () => {
    const limited = createApp({ db, mailer, authLimits: { login: 2, register: 5, email: 5 } });
    const attempt = (email: string) => request(limited).post("/auth/login").send({ email, password: "wrong" });

    await attempt("target@example.com");
    await attempt("target@example.com");

    expect((await attempt("TARGET@example.com")).status).toBe(429);
    expect((await attempt("someone-else@example.com")).status).toBe(401);
  });
});
