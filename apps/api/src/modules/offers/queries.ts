import { and, eq, inArray } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { offers } from "../../db/schema.js";

/** Kept apart from the offer service so that stage moves and messages can ask without a loop. */
export async function hasOffer(
  db: Pick<Db, "select">,
  applicationId: string,
  statuses: ("sent" | "accepted")[],
) {
  const [found] = await db
    .select({ id: offers.id })
    .from(offers)
    .where(and(eq(offers.applicationId, applicationId), inArray(offers.status, statuses)))
    .limit(1);
  return Boolean(found);
}
