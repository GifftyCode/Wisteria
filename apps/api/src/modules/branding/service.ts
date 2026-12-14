import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { organisations } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import type { Storage } from "../../storage/storage.js";

export const maxLogoBytes = 1024 * 1024;

// No SVG: it can carry scripts.
const kinds = {
  png: { type: "image/png", matches: (data: Buffer) => data.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) },
  jpg: { type: "image/jpeg", matches: (data: Buffer) => data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) },
  webp: {
    type: "image/webp",
    matches: (data: Buffer) => data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP",
  },
};

/** What a public page needs to look like the company. The address changes when the logo does. */
export const brandingOf = (company: { slug: string; logoKey: string | null; brandColour: string | null }) => ({
  brandColour: company.brandColour,
  logo: company.logoKey ? `/careers/${company.slug}/logo?v=${company.logoKey.slice(-12)}` : null,
});

const logoKeyOf = async (db: Db, organisationId: string) =>
  (await db.select({ key: organisations.logoKey }).from(organisations).where(eq(organisations.id, organisationId)))[0]
    ?.key ?? null;

export async function saveLogo(db: Db, storage: Storage, organisationId: string, data: Buffer | undefined) {
  // The first bytes decide what it is; the name and claimed type are ignored.
  const found = data && Object.entries(kinds).find(([, kind]) => kind.matches(data));
  if (!found) {
    throw new HttpError(400, "Please check the highlighted fields", { logo: ["Upload a PNG, JPG or WebP image"] });
  }

  const previous = await logoKeyOf(db, organisationId);
  const key = `${organisationId}/logo-${randomUUID()}.${found[0]}`;
  await storage.save(key, data);
  await db.update(organisations).set({ logoKey: key }).where(eq(organisations.id, organisationId));
  if (previous) await storage.remove(previous);
}

export async function removeLogo(db: Db, storage: Storage, organisationId: string) {
  const previous = await logoKeyOf(db, organisationId);
  await db.update(organisations).set({ logoKey: null }).where(eq(organisations.id, organisationId));
  if (previous) await storage.remove(previous);
}

export async function readLogo(db: Db, storage: Storage, slug: string) {
  const [company] = await db.select({ key: organisations.logoKey }).from(organisations).where(eq(organisations.slug, slug));
  if (!company?.key) throw new HttpError(404, "Not found");
  const extension = company.key.split(".").pop() as keyof typeof kinds;
  return { type: kinds[extension].type, data: await storage.read(company.key) };
}
