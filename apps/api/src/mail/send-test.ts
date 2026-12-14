import { env } from "../env.js";
import { createMailer } from "./mailer.js";

/** Checks the email settings: `pnpm mail:test you@example.com` */
const to = process.argv[2];
if (!to) {
  console.error("Give an address: pnpm mail:test you@example.com");
  process.exit(1);
}
if (!env.SMTP_URL) console.log("SMTP_URL is not set, so the email is only printed here.");

try {
  await createMailer().send({
    to,
    subject: `A test from ${env.APP_NAME}`,
    text: "If you can read this, your email settings work.",
  });
  if (env.SMTP_URL) console.log(`Your provider accepted the message for ${to}.`);
} catch {
  process.exitCode = 1;
}
