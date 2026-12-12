import { and, asc, count, eq } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { invitations, organisationMembers, organisations, users } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import { can, type Role } from "./permissions.js";

type Actor = { userId: string; role: Role };
type Transaction = Parameters<Parameters<Db["transaction"]>[0]>[0];

export const listMembers = (db: Db, organisationId: string) =>
  db
    .select({ userId: users.id, name: users.name, email: users.email, role: organisationMembers.role })
    .from(organisationMembers)
    .innerJoin(users, eq(users.id, organisationMembers.userId))
    .where(eq(organisationMembers.organisationId, organisationId))
    .orderBy(asc(organisationMembers.createdAt));

const membership = (organisationId: string, userId: string) =>
  and(eq(organisationMembers.organisationId, organisationId), eq(organisationMembers.userId, userId));

/**
 * Changes one member inside a lock on the organisation, so two owners cannot
 * remove each other at the same moment and leave the company with nobody in charge.
 */
async function changeMember(
  db: Db,
  organisationId: string,
  actor: Actor,
  userId: string,
  newRole: Role | null,
) {
  await db.transaction(async (tx: Transaction) => {
    await tx.select({ id: organisations.id }).from(organisations).where(eq(organisations.id, organisationId)).for("update");

    // Read the actor again inside the lock: their role may have just changed.
    const [current] = await tx.select().from(organisationMembers).where(membership(organisationId, actor.userId));
    const [target] = await tx.select().from(organisationMembers).where(membership(organisationId, userId));
    if (!current) throw new HttpError(404, "Not found");
    if (!target) throw new HttpError(404, "That person is not in this company");

    const leaving = newRole === null && userId === actor.userId;
    if (!leaving && !can(current.role, "members:manage")) throw new HttpError(403, "Your role does not allow that");
    if ((target.role === "owner" || newRole === "owner") && !can(current.role, "owners:manage")) {
      throw new HttpError(403, "Only an owner can change owners");
    }

    if (target.role === "owner" && newRole !== "owner") {
      const [owners] = await tx
        .select({ total: count() })
        .from(organisationMembers)
        .where(and(eq(organisationMembers.organisationId, organisationId), eq(organisationMembers.role, "owner")));
      if (owners!.total <= 1) throw new HttpError(409, "A company needs at least one owner");
    }

    if (newRole === null) {
      await tx.delete(organisationMembers).where(membership(organisationId, userId));
    } else {
      await tx.update(organisationMembers).set({ role: newRole }).where(membership(organisationId, userId));
    }

    // Invitations sent by someone who can no longer invite are cancelled with them.
    if (newRole === null || !can(newRole, "members:manage")) {
      await tx
        .delete(invitations)
        .where(and(eq(invitations.organisationId, organisationId), eq(invitations.invitedBy, userId)));
    }
  });
}

export const changeRole = (db: Db, organisationId: string, actor: Actor, userId: string, role: Role) =>
  changeMember(db, organisationId, actor, userId, role);

export const removeMember = (db: Db, organisationId: string, actor: Actor, userId: string) =>
  changeMember(db, organisationId, actor, userId, null);
