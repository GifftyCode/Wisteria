import { randomBytes } from "node:crypto";
import { and, asc, count, eq, min } from "drizzle-orm";
import type { z } from "zod";
import type { Db } from "../../db/client.js";
import { isUniqueViolation } from "../../db/errors.js";
import { organisationMembers, organisations, users } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import { brandingOf } from "../branding/service.js";
import { trialOf } from "../plans/service.js";
import type { PlanKey } from "../plans/plans.js";
import { permissionsFor } from "./permissions.js";
import type { createOrganisationSchema, settingsSchema } from "./schemas.js";

export const maxOwnedOrganisations = 10;

export function slugify(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 48)
    .replace(/^-+|-+$/g, "");
  return slug || "workspace";
}

const publicColumns = {
  id: organisations.id,
  name: organisations.name,
  slug: organisations.slug,
  industry: organisations.industry,
  size: organisations.size,
  country: organisations.country,
  currency: organisations.currency,
  timeZone: organisations.timeZone,
  replyDays: organisations.replyDays,
  fairReview: organisations.fairReview,
  brandColour: organisations.brandColour,
  about: organisations.about,
  logoKey: organisations.logoKey,
  plan: organisations.plan,
  trialEndsAt: organisations.trialEndsAt,
  role: organisationMembers.role,
};

/** The only way organisations are read: always through the user's own membership. */
const membershipsOf = (db: Db, userId: string, slug?: string) =>
  db
    .select(publicColumns)
    .from(organisationMembers)
    .innerJoin(organisations, eq(organisations.id, organisationMembers.organisationId))
    .where(and(eq(organisationMembers.userId, userId), slug === undefined ? undefined : eq(organisations.slug, slug)))
    .orderBy(asc(organisationMembers.createdAt));

type Row = { role: Parameters<typeof permissionsFor>[0]; slug: string; logoKey: string | null; brandColour: string | null; plan: PlanKey; trialEndsAt: Date };

const withPermissions = <T extends Row>({ logoKey, plan, trialEndsAt, ...organisation }: T) => ({
  ...organisation,
  trial: trialOf({ plan, trialEndsAt }),
  ...brandingOf({ ...organisation, logoKey }),
  permissions: permissionsFor(organisation.role),
});

export const listOrganisations = async (db: Db, userId: string) => (await membershipsOf(db, userId)).map(withPermissions);

export async function findOrganisation(db: Db, userId: string, slug: string) {
  const [organisation] = await membershipsOf(db, userId, slug);
  return organisation ? withPermissions(organisation) : null;
}

export const updateSettings = (db: Db, organisationId: string, settings: z.output<typeof settingsSchema>) =>
  db.update(organisations).set(settings).where(eq(organisations.id, organisationId));

export async function createOrganisation(db: Db, userId: string, input: z.output<typeof createOrganisationSchema>) {
  const base = slugify(input.name);

  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${randomBytes(3).toString("hex")}`;
    try {
      await db.transaction(async (tx) => {
        // Lock the user row so parallel requests cannot slip past the limit.
        await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
        const [owned] = await tx
          .select({ total: count(), firstTrialEnds: min(organisations.trialEndsAt) })
          .from(organisationMembers)
          .innerJoin(organisations, eq(organisations.id, organisationMembers.organisationId))
          .where(and(eq(organisationMembers.userId, userId), eq(organisationMembers.role, "owner")));
        if (owned!.total >= maxOwnedOrganisations) {
          throw new HttpError(403, `You can own up to ${maxOwnedOrganisations} organisations`);
        }

        const [created] = await tx
          .insert(organisations)
          // One trial per person: another workspace does not start the 14 days again.
          .values({ ...input, slug, trialEndsAt: owned!.firstTrialEnds ?? undefined })
          .returning({ id: organisations.id });
        await tx.insert(organisationMembers).values({ organisationId: created!.id, userId, role: "owner" });
      });
      return (await findOrganisation(db, userId, slug))!;
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  throw new HttpError(409, "Could not create a web address for that name. Please try a different name.");
}
