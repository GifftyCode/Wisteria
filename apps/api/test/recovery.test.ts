import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { emailTokens, users } from "../src/db/schema.js";
import type { Email } from "../src/mail/mailer.js";
import { testDatabaseUrl } from "./database.js";

const { db, pool } = createDb(testDatabaseUrl);
const outbox: Email[] = [];
const mailer = { send: async (email: Email) => void outbox.push(email) };
const app = createApp({ db, mailer, authLimits: { login: 1000, register: 1000, email: 1000 } });
afterAll(() => pool.end());

const password = "a-long-safe-password";

/** Waits for the nth email to an address, then returns the token in its link. */
function tokenSentTo(email: string, nth = 1) {
  return vi.waitFor(() => {
    const found = outbox.filter((message) => message.to === email)[nth - 1];
    expect(found).toBeDefined();
    return /#token=([\w-]+)/.exec(found!.text)![1]!;
  });
}

async function signUp(email: string) {
  const agent = request.agent(app);
  await agent.post("/auth/register").send({ name: "Ada Obi", email, password }).expect(201);
  return agent;
}

const login = (email: string, secret: string) => request(app).post("/auth/login").send({ email, password: secret });

describe("email verification", () => {
  it("confirms the address with the emailed link, once", async () => {
    const agent = await signUp("verify@example.com");
    const token = await tokenSentTo("verify@example.com");

    await request(app).post("/auth/verify-email").send({ token }).expect(204);
    expect((await agent.get("/auth/me")).body.user.emailVerified).toBe(true);
    await request(app).post("/auth/verify-email").send({ token }).expect(400);
  });

  it("cancels the earlier link when a new one is requested", async () => {
    const agent = await signUp("resend@example.com");
    const first = await tokenSentTo("resend@example.com");
    await agent.post("/auth/verify-email/resend").expect(202);
    const second = await tokenSentTo("resend@example.com", 2);

    await request(app).post("/auth/verify-email").send({ token: first }).expect(400);
    await request(app).post("/auth/verify-email").send({ token: second }).expect(204);
  });

  it("only resends to someone who is signed in", async () => {
    await request(app).post("/auth/verify-email/resend").expect(401);
  });

  it("rejects an expired link", async () => {
    await signUp("late@example.com");
    const token = await tokenSentTo("late@example.com");
    const [user] = await db.select().from(users).where(eq(users.email, "late@example.com"));
    await db.update(emailTokens).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(emailTokens.userId, user!.id));

    await request(app).post("/auth/verify-email").send({ token }).expect(400);
  });
});

describe("password reset", () => {
  it("sets a new password and signs out every device", async () => {
    const agent = await signUp("forgot@example.com");
    await tokenSentTo("forgot@example.com");
    await request(app).post("/auth/forgot-password").send({ email: "Forgot@Example.com" }).expect(202);
    const token = await tokenSentTo("forgot@example.com", 2);

    await request(app).post("/auth/reset-password").send({ token, password: "a-brand-new-password" }).expect(204);

    expect((await agent.get("/auth/me")).status).toBe(401);
    expect((await login("forgot@example.com", password)).status).toBe(401);
    const signedIn = await login("forgot@example.com", "a-brand-new-password");
    expect(signedIn.body.user.emailVerified).toBe(true);
    await request(app).post("/auth/reset-password").send({ token, password: "another-password" }).expect(400);
  });

  it("answers the same way for unknown addresses and sends nothing", async () => {
    await request(app).post("/auth/forgot-password").send({ email: "ghost@example.com" }).expect(202);
    expect(outbox.some((message) => message.to === "ghost@example.com")).toBe(false);
  });

  it("does not accept a verification link as a reset link", async () => {
    await signUp("mixup@example.com");
    const token = await tokenSentTo("mixup@example.com");
    await request(app).post("/auth/reset-password").send({ token, password: "a-brand-new-password" }).expect(400);
  });

  it("keeps the link usable if the new password is too short", async () => {
    await signUp("short@example.com");
    await tokenSentTo("short@example.com");
    await request(app).post("/auth/forgot-password").send({ email: "short@example.com" });
    const token = await tokenSentTo("short@example.com", 2);

    await request(app).post("/auth/reset-password").send({ token, password: "tiny" }).expect(400);
    await request(app).post("/auth/reset-password").send({ token, password: "long-enough-now" }).expect(204);
  });
});
