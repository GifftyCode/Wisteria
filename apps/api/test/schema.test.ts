import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { createDb } from "../src/db/client.js";
import { sessions, users } from "../src/db/schema.js";
import { testDatabaseUrl } from "./database.js";

const { db, pool } = createDb(testDatabaseUrl);
afterAll(() => pool.end());

async function addUser(email: string) {
  const [user] = await db.insert(users).values({ email, name: "Test Person" }).returning();
  return user!;
}

describe("database", () => {
  it("creates active, unverified accounts by default", async () => {
    const user = await addUser("new@example.com");
    expect(user.status).toBe("active");
    expect(user.emailVerifiedAt).toBeNull();
  });

  it("refuses a second account with the same email in another case", async () => {
    await addUser("ada@example.com");
    await expect(addUser("ADA@example.com")).rejects.toMatchObject({ cause: { code: "23505" } });
  });

  it("removes a user's sessions when the user is deleted", async () => {
    const user = await addUser("leaving@example.com");
    await db.insert(sessions).values({ userId: user.id, tokenHash: "hash", expiresAt: new Date(Date.now() + 60_000) });

    await db.delete(users).where(eq(users.id, user.id));

    expect(await db.select().from(sessions).where(eq(sessions.userId, user.id))).toHaveLength(0);
  });
});
