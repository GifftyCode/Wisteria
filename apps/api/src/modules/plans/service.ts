import { and, count, eq, gt, ne } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { invitations, jobs, organisationMembers, organisations } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import { plans, type PlanKey } from "./plans.js";

type Transaction = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Subscription = { plan: PlanKey; trialEndsAt: Date };

const dayMs = 24 * 60 * 60 * 1000;

export const trialOver = ({ plan, trialEndsAt }: Subscription) => plan === "trial" && trialEndsAt <= new Date();

/** Null once a company is on a paid plan. */
export function trialOf(subscription: Subscription) {
  if (subscription.plan !== "trial") return null;
  const left = subscription.trialEndsAt.getTime() - Date.now();
  return { over: left <= 0, daysLeft: Math.max(0, Math.ceil(left / dayMs)) };
}

/**
 * Reads the plan and holds a lock on the company until the transaction ends,
 * so two requests at the same moment cannot both take the last place.
 */
async function lockedPlan(tx: Transaction, organisationId: string) {
  const [subscription] = await tx
    .select({ plan: organisations.plan, trialEndsAt: organisations.trialEndsAt })
    .from(organisations)
    .where(eq(organisations.id, organisationId))
    .for("no key update");
  if (!subscription) throw new HttpError(404, "Not found");
  return { ...subscription, ...plans[subscription.plan] };
}

const counted = (total: number, one: string, many: string) => `${total} ${total === 1 ? one : many}`;

const publishedJobs = (db: Pick<Db, "select">, organisationId: string) =>
  db
    .select({ total: count() })
    .from(jobs)
    .where(and(eq(jobs.organisationId, organisationId), eq(jobs.status, "published")))
    .then(([row]) => row!.total);

const members = (db: Pick<Db, "select">, organisationId: string) =>
  db
    .select({ total: count() })
    .from(organisationMembers)
    .where(eq(organisationMembers.organisationId, organisationId))
    .then(([row]) => row!.total);

const waitingInvitations = (db: Pick<Db, "select">, organisationId: string, exceptEmail?: string) =>
  db
    .select({ total: count() })
    .from(invitations)
    .where(
      and(
        eq(invitations.organisationId, organisationId),
        gt(invitations.expiresAt, new Date()),
        exceptEmail === undefined ? undefined : ne(invitations.email, exceptEmail),
      ),
    )
    .then(([row]) => row!.total);

export async function assertCanPublish(tx: Transaction, organisationId: string) {
  const plan = await lockedPlan(tx, organisationId);
  if (trialOver(plan)) throw new HttpError(403, "Your free trial has ended. Choose a plan to publish jobs.");
  if (plan.jobs !== null && (await publishedJobs(tx, organisationId)) >= plan.jobs) {
    throw new HttpError(
      403,
      `Your plan includes ${counted(plan.jobs, "active job", "active jobs")}. Close a job or move to a bigger plan.`,
    );
  }
}

/** A waiting invitation holds a place. Inviting the same address again reuses its place. */
export async function assertCanInvite(tx: Transaction, organisationId: string, email: string) {
  const plan = await lockedPlan(tx, organisationId);
  if (trialOver(plan)) throw new HttpError(403, "Your free trial has ended. Choose a plan to invite people.");
  if (plan.members === null) return;
  const taken = (await members(tx, organisationId)) + (await waitingInvitations(tx, organisationId, email));
  if (taken >= plan.members) {
    throw new HttpError(
      403,
      `Your plan includes ${counted(plan.members, "team member", "team members")}, counting invitations still waiting. Cancel an invitation or move to a bigger plan.`,
    );
  }
}

/** Checked again on arrival: the plan may have changed since the invitation was sent. */
export async function assertCanJoin(tx: Transaction, organisationId: string) {
  const plan = await lockedPlan(tx, organisationId);
  if (trialOver(plan) || (plan.members !== null && (await members(tx, organisationId)) >= plan.members)) {
    throw new HttpError(403, "This company can't add new people right now. Please let the person who invited you know.");
  }
}

export async function planUsage(db: Db, organisationId: string) {
  const [subscription] = await db
    .select({ plan: organisations.plan, trialEndsAt: organisations.trialEndsAt })
    .from(organisations)
    .where(eq(organisations.id, organisationId));
  const plan = plans[subscription!.plan];
  const [jobsUsed, membersUsed, invited] = await Promise.all([
    publishedJobs(db, organisationId),
    members(db, organisationId),
    waitingInvitations(db, organisationId),
  ]);
  return {
    name: plan.name,
    trial: trialOf(subscription!),
    jobs: { used: jobsUsed, limit: plan.jobs },
    members: { used: membersUsed, invited, limit: plan.members },
  };
}
