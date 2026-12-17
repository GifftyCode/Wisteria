import { and, asc, count, eq, gt, sql } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { invitations, organisationMembers, organisations, users } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import type { Mailer } from "../../mail/mailer.js";
import { hashToken, newToken } from "../auth/token.js";
import { invitationEmail } from "./emails.js";
import { assertCanInvite, assertCanJoin } from "../plans/service.js";
import type { Role } from "./permissions.js";

const lifetimeMs = 7 * 24 * 60 * 60 * 1000;
export const maxPendingInvitations = 100;

const expired = () => new HttpError(400, "This invitation has expired or was cancelled. Please ask for a new one.");

const live = (token: string) => and(eq(invitations.tokenHash, hashToken(token)), gt(invitations.expiresAt, new Date()));

export const listInvitations = (db: Db, organisationId: string) =>
  db
    .select({ id: invitations.id, email: invitations.email, role: invitations.role, expiresAt: invitations.expiresAt })
    .from(invitations)
    .where(and(eq(invitations.organisationId, organisationId), gt(invitations.expiresAt, new Date())))
    .orderBy(asc(invitations.createdAt));

export async function invite(
  db: Db,
  mailer: Mailer,
  organisation: { id: string; name: string },
  inviter: { id: string; name: string },
  input: { email: string; role: Role },
) {
  const [member] = await db
    .select({ id: users.id })
    .from(organisationMembers)
    .innerJoin(users, eq(users.id, organisationMembers.userId))
    .where(and(eq(organisationMembers.organisationId, organisation.id), sql`lower(${users.email}) = ${input.email}`));
  if (member) throw new HttpError(409, "That person is already in your company");

  const [pending] = await db
    .select({ total: count() })
    .from(invitations)
    .where(and(eq(invitations.organisationId, organisation.id), gt(invitations.expiresAt, new Date())));
  if (pending!.total >= maxPendingInvitations) {
    throw new HttpError(403, "There are too many invitations waiting. Cancel some first.");
  }

  const token = newToken();
  const values = {
    organisationId: organisation.id,
    ...input,
    invitedBy: inviter.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + lifetimeMs),
  };
  await db.transaction(async (tx) => {
    await assertCanInvite(tx, organisation.id, input.email);
    await tx
      .insert(invitations)
      .values(values)
      .onConflictDoUpdate({ target: [invitations.organisationId, invitations.email], set: values });
  });

  await mailer.send(invitationEmail(input.email, inviter.name, organisation.name, token));
}

export async function cancelInvitation(db: Db, organisationId: string, id: string) {
  const removed = await db
    .delete(invitations)
    .where(and(eq(invitations.id, id), eq(invitations.organisationId, organisationId)))
    .returning({ id: invitations.id });
  if (removed.length === 0) throw new HttpError(404, "Not found");
}

/** What the holder of an invitation link may see before accepting. */
export async function previewInvitation(db: Db, token: string) {
  const [found] = await db
    .select({ email: invitations.email, role: invitations.role, company: organisations.name })
    .from(invitations)
    .innerJoin(organisations, eq(organisations.id, invitations.organisationId))
    .where(live(token));
  if (!found) throw expired();

  const [account] = await db.select({ id: users.id }).from(users).where(sql`lower(${users.email}) = ${found.email}`);
  return { ...found, hasAccount: Boolean(account) };
}

export async function acceptInvitation(db: Db, user: { id: string; email: string }, token: string) {
  return db.transaction(async (tx) => {
    const [invitation] = await tx.delete(invitations).where(live(token)).returning();
    if (!invitation) throw expired();
    // Throwing rolls the deletion back, so the right person can still use the link.
    if (invitation.email !== user.email.toLowerCase()) {
      throw new HttpError(403, "This invitation was sent to a different email address");
    }

    const [already] = await tx
      .select({ userId: organisationMembers.userId })
      .from(organisationMembers)
      .where(and(eq(organisationMembers.organisationId, invitation.organisationId), eq(organisationMembers.userId, user.id)));
    if (!already) await assertCanJoin(tx, invitation.organisationId);

    await tx
      .insert(organisationMembers)
      .values({ organisationId: invitation.organisationId, userId: user.id, role: invitation.role })
      .onConflictDoNothing();
    // Receiving the invitation proves the address is theirs.
    await tx
      .update(users)
      .set({ emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())` })
      .where(eq(users.id, user.id));

    const [organisation] = await tx
      .select({ slug: organisations.slug })
      .from(organisations)
      .where(eq(organisations.id, invitation.organisationId));
    return organisation!;
  });
}
