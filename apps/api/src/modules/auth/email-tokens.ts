import { and, eq, gt } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { emailTokens } from "../../db/schema.js";
import { hashToken, newToken } from "./token.js";

type Purpose = (typeof emailTokens.$inferSelect)["purpose"];

export const lifetimeMinutes: Record<Purpose, number> = { verify_email: 24 * 60, reset_password: 60 };

/** Creates a token and cancels any earlier one for the same purpose. */
export async function issueEmailToken(db: Db, userId: string, purpose: Purpose) {
  const token = newToken();
  await db.transaction(async (tx) => {
    await tx.delete(emailTokens).where(and(eq(emailTokens.userId, userId), eq(emailTokens.purpose, purpose)));
    await tx.insert(emailTokens).values({
      userId,
      purpose,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + lifetimeMinutes[purpose] * 60 * 1000),
    });
  });
  return token;
}

/** Uses up a token. Deleting and reading in one statement means it can only ever work once. */
export async function consumeEmailToken(db: Pick<Db, "delete">, token: string, purpose: Purpose) {
  const [row] = await db
    .delete(emailTokens)
    .where(
      and(
        eq(emailTokens.tokenHash, hashToken(token)),
        eq(emailTokens.purpose, purpose),
        gt(emailTokens.expiresAt, new Date()),
      ),
    )
    .returning({ userId: emailTokens.userId });
  return row?.userId ?? null;
}
