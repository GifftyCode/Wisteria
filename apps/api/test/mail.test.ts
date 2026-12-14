import type { AddressInfo } from "node:net";
import { SMTPServer } from "smtp-server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { envRules } from "../src/env.js";
import { smtpMailer } from "../src/mail/mailer.js";

const received: string[] = [];
const server = new SMTPServer({
  authOptional: true,
  disabledCommands: ["STARTTLS"],
  onData(stream, _session, done) {
    let raw = "";
    stream.on("data", (chunk) => (raw += chunk));
    stream.on("end", () => {
      received.push(raw);
      done();
    });
  },
});
let port: number;

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.server.address() as AddressInfo).port;
});
afterAll(() => new Promise<void>((resolve) => server.close(resolve)));

const mailer = (at: number, requireTLS = false) =>
  smtpMailer({ url: `smtp://127.0.0.1:${at}`, from: "hello@wisteria.test", appName: "Wisteria", requireTLS });
const email = { to: "tara@example.com", subject: "An update", text: "We are reading your application." };

describe("sending over SMTP", () => {
  it("delivers the message in the company's name, with replies going to the sender", async () => {
    await mailer(port).send({ ...email, onBehalfOf: "Open Co", replyTo: "ada@openco.test" });
    const raw = received.at(-1)!;
    expect(raw).toContain("From: Open Co via Wisteria <hello@wisteria.test>");
    expect(raw).toContain("To: tara@example.com");
    expect(raw).toContain("Reply-To: ada@openco.test");
    expect(raw).toContain("We are reading your application.");
  });

  it("does not let a company name add headers", async () => {
    await mailer(port).send({ ...email, onBehalfOf: "Open Co\r\nBcc: victim@example.com" });
    expect(received.at(-1)).not.toMatch(/^Bcc:/m);
  });

  it("fails with a plain message that does not log who it was for", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    // Port 1 has nothing listening.
    await expect(mailer(1).send(email)).rejects.toMatchObject({ status: 502 });
    expect(logged.mock.calls.join()).not.toContain("tara");
    logged.mockRestore();
  });

  it("refuses to send unencrypted when encryption is required", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const before = received.length;
    await expect(mailer(port, true).send(email)).rejects.toMatchObject({ status: 502 });
    expect(received).toHaveLength(before);
    logged.mockRestore();
  });
});

describe("email settings", () => {
  const production = {
    NODE_ENV: "production",
    DATABASE_URL: "postgres://app:secret@db.internal:5432/app",
    APP_SECRET: "x".repeat(32),
  };
  const problems = (values: object) =>
    envRules.safeParse(values).error?.issues.map((issue) => issue.path.join()) ?? [];

  it("will not run in production without a provider and a sender", () => {
    expect(problems(production)).toEqual(["SMTP_URL"]);
    expect(problems({ ...production, SMTP_URL: "smtp://mail.internal:587" })).toEqual(["MAIL_FROM"]);
    expect(problems({ ...production, SMTP_URL: "smtp://mail.internal:587", MAIL_FROM: "hi@example.com" })).toEqual([]);
    expect(problems({ SMTP_URL: "https://mail.internal", MAIL_FROM: "hi@example.com" })).toEqual(["SMTP_URL"]);
  });
});
