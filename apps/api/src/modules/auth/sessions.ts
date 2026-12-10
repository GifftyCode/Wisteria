import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { sessions, users } from "../../db/schema.js";

export const sessionLifetimeMs = 30 * 24 * 60 * 60 * 1000;
const touchAfterMs = 60 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(db: Db, userId: string, device: { userAgent?: string; ipAddress?: string }) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(sessions).values({
    userId,
    tokenHash: hashToken(token),
    userAgent: device.userAgent?.slice(0, 500),
    ipAddress: device.ipAddress,
    expiresAt: new Date(Date.now() + sessionLifetimeMs),
  });
  return token;
}

/** The signed-in user for a token, or null if it is unknown, expired or suspended. */
export async function findSessionUser(db: Db, token: string) {
  const [row] = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())));

  if (!row || row.user.status !== "active") return null;

  if (Date.now() - row.session.lastUsedAt.getTime() > touchAfterMs) {
    await db.update(sessions).set({ lastUsedAt: new Date() }).where(eq(sessions.id, row.session.id));
  }
  return row.user;
}

export async function deleteSession(db: Db, token: string) {
  await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
}
