import { sql } from "drizzle-orm";
import type { z } from "zod";
import type { Db } from "../../db/client.js";
import { users } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import { checkPassword, hashPassword } from "./password.js";
import type { loginSchema, registerSchema } from "./schemas.js";

type User = typeof users.$inferSelect;

/** The only user fields that ever leave the API. */
export function toPublicUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerifiedAt !== null,
  };
}

const isUniqueViolation = (error: unknown) => (error as { cause?: { code?: string } }).cause?.code === "23505";

export async function register(db: Db, input: z.output<typeof registerSchema>) {
  const passwordHash = await hashPassword(input.password);
  try {
    const [user] = await db.insert(users).values({ name: input.name, email: input.email, passwordHash }).returning();
    return user!;
  } catch (error) {
    // The database index decides, so two simultaneous sign-ups cannot both succeed.
    if (isUniqueViolation(error)) throw new HttpError(409, "An account with this email already exists");
    throw error;
  }
}

export async function authenticate(db: Db, input: z.output<typeof loginSchema>) {
  const [user] = await db.select().from(users).where(sql`lower(${users.email}) = ${input.email}`);

  if (!(await checkPassword(input.password, user?.passwordHash))) {
    throw new HttpError(401, "Email or password is incorrect");
  }
  if (user!.status !== "active") throw new HttpError(403, "This account is suspended");
  return user!;
}
