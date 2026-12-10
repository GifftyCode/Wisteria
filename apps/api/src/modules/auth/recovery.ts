import { and, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { emailTokens, sessions, users } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import type { Mailer } from "../../mail/mailer.js";
import { consumeEmailToken, issueEmailToken } from "./email-tokens.js";
import { passwordResetEmail, verificationEmail } from "./emails.js";
import { hashPassword } from "./password.js";

type User = typeof users.$inferSelect;

const expiredLink = () => new HttpError(400, "This link has expired or was already used. Please ask for a new one.");

export async function sendVerification(db: Db, mailer: Mailer, user: User) {
  if (user.emailVerifiedAt) return;
  await mailer.send(verificationEmail(user, await issueEmailToken(db, user.id, "verify_email")));
}

export async function verifyEmail(db: Db, token: string) {
  const userId = await consumeEmailToken(db, token, "verify_email");
  if (!userId) throw expiredLink();
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, userId));
}

export async function sendPasswordReset(db: Db, mailer: Mailer, email: string) {
  const [user] = await db.select().from(users).where(sql`lower(${users.email}) = ${email}`);
  if (!user || user.status !== "active") return;
  await mailer.send(passwordResetEmail(user, await issueEmailToken(db, user.id, "reset_password")));
}

export async function resetPassword(db: Db, token: string, password: string) {
  const passwordHash = await hashPassword(password);

  await db.transaction(async (tx) => {
    const userId = await consumeEmailToken(tx, token, "reset_password");
    if (!userId) throw expiredLink();

    // Receiving the link also proves the address belongs to this person.
    await tx
      .update(users)
      .set({ passwordHash, emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())` })
      .where(eq(users.id, userId));
    // Sign out everywhere: whoever knew the old password loses access.
    await tx.delete(sessions).where(eq(sessions.userId, userId));
    await tx.delete(emailTokens).where(eq(emailTokens.userId, userId));
  });
}
