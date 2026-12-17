/** Puts a company on a plan by hand: `pnpm plan:set <company-slug> <plan>`. Choosing `trial` restarts the trial. */
import { eq } from "drizzle-orm";
import { createDb } from "../../db/client.js";
import { organisations } from "../../db/schema.js";
import { env } from "../../env.js";
import { planKeys, plans, trialDays, type PlanKey } from "./plans.js";

const [slug, plan] = process.argv.slice(2);
if (!slug || !planKeys.includes(plan as PlanKey)) {
  console.error(`Usage: pnpm plan:set <company-slug> <${planKeys.join(" | ")}>`);
  process.exit(1);
}

const { db, pool } = createDb(env.DATABASE_URL);
const [updated] = await db
  .update(organisations)
  .set({
    plan: plan as PlanKey,
    ...(plan === "trial" && { trialEndsAt: new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000) }),
  })
  .where(eq(organisations.slug, slug))
  .returning({ name: organisations.name });
await pool.end();

if (!updated) {
  console.error(`No company has the address "${slug}". It is the last part of its careers page link.`);
  process.exit(1);
}
console.log(`${updated.name} is now on ${plans[plan as PlanKey].name}.`);
