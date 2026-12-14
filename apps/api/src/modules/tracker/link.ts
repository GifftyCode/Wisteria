import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../../env.js";

// The link is derived from the application, so it can be put in any later email
// and there is no secret in the database for a leak to expose.
const sign = (applicationId: string) =>
  createHmac("sha256", env.APP_SECRET).update(`tracker:${applicationId}`).digest("base64url");

export const trackerLink = (applicationId: string) => `${env.WEB_ORIGIN}/track/${applicationId}/${sign(applicationId)}`;

export function isTrackerSignature(applicationId: string, signature: string) {
  const expected = Buffer.from(sign(applicationId));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
