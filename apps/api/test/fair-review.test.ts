import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import JSZip from "jszip";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDb } from "../src/db/client.js";
import { users } from "../src/db/schema.js";
import type { Email } from "../src/mail/mailer.js";
import { cvText } from "../src/modules/applications/cv-text.js";
import { redact } from "../src/modules/applications/fair-review.js";
import { localStorage } from "../src/storage/storage.js";
import { testDatabaseUrl } from "./database.js";

const uploads = await mkdtemp(path.join(tmpdir(), "fair-test-"));
const { db, pool } = createDb(testDatabaseUrl);
const outbox: Email[] = [];
const app = createApp({
  db,
  mailer: { send: async (email: Email) => void outbox.push(email) },
  storage: localStorage(uploads),
  authLimits: { login: 1000, register: 1000, email: 1000 },
  applyLimit: 1000,
});
afterAll(async () => {
  await pool.end();
  await rm(uploads, { recursive: true, force: true });
});

/** A one page PDF showing each line. */
function pdfWith(lines: string[]) {
  const content = `BT /F1 12 Tf 50 750 Td 14 TL ${lines.map((line) => `(${line}) Tj T*`).join(" ")} ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const start = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`).join("")}`;
  return Buffer.from(`${pdf}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
}

async function docxWith(text: string) {
  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>',
  );
  zip.file(
    "word/document.xml",
    `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`,
  );
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

const docxType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

describe("hiding who someone is", () => {
  const person = { name: "Amara Okafor", email: "amara@example.com", phone: "0803 123 4567", link: null };

  it("removes names, contacts, schools and personal lines but keeps the work", () => {
    const text = redact(
      [
        "AMARA OKAFOR",
        "amara@example.com | +234 803 123 4567 | linkedin.com/in/amara",
        "Date of birth: 4 May 1996",
        "Gender: Female",
        "Obafemi Awolowo University, 2014 - 2018",
        "University of Lagos",
        "Call me on 0803 123 4567.",
        "Rebuilt onboarding for 120 staff, 2019 - 2023.",
      ].join("\n"),
      person,
    );
    for (const secret of ["AMARA", "OKAFOR", "example.com", "803", "linkedin", "1996", "Female", "Awolowo", "Lagos"]) {
      expect(text).not.toContain(secret);
    }
    expect(text).toContain("Rebuilt onboarding for 120 staff, 2019 - 2023.");
    expect(text).toContain("2014 - 2018");
  });

  it("reads words from PDF and Word files, and gives up quietly on others", async () => {
    expect(await cvText(pdfWith(["Taught maths", "for five years"]), "application/pdf")).toMatch(/Taught maths\s+for five/);
    expect(await cvText(await docxWith("Taught maths"), docxType)).toBe("Taught maths");
    expect(await cvText(Buffer.from("%PDF-1.7 broken"), "application/pdf")).toBeNull();
    expect(await cvText(Buffer.from("anything"), "application/msword")).toBeNull();
    // Unpacks to far more than any real CV.
    expect(await cvText(await docxWith("a".repeat(25 * 1024 * 1024)), docxType)).toBeNull();
  }, 30_000); // The PDF and Word libraries are slow to load when every test file runs at once.
});

describe("Fair Review", () => {
  it("withholds identity everywhere until the candidate is shortlisted", async () => {
    const agent = request.agent(app);
    const res = await agent
      .post("/auth/register")
      .send({ name: "Ada Obi", email: "fair-owner@example.com", password: "a-long-safe-password" });
    await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, res.body.user.id));
    const { slug } = (
      await agent
        .post("/organisations")
        .send({ name: "Fair Co", size: "1-10", country: "NG", currency: "NGN", timeZone: "Africa/Lagos" })
    ).body.organisation;
    const jobId = (
      await agent.post(`/organisations/${slug}/jobs`).send({
        title: "Teacher",
        employmentType: "full_time",
        workArrangement: "remote",
        experienceLevel: "mid",
        currency: "NGN",
        salaryPeriod: "month",
        description: "A description that is comfortably long enough to publish.",
        requirements: ["Taught maths", "Love teaching"],
      })
    ).body.job.id;
    await agent.post(`/organisations/${slug}/jobs/${jobId}/status`).send({ status: "published" });
    await request(app)
      .post(`/careers/${slug}/jobs/${jobId}/apply`)
      .field("name", "Amara Okafor")
      .field("email", "amara@example.com")
      .field("phone", "0803 123 4567")
      .field("coverLetter", "I am Amara and I love teaching.")
      .field("consent", "yes")
      .attach("cv", pdfWith(["Amara Okafor", "Taught maths for five years"]), "Amara Okafor CV.pdf")
      .expect(202);

    const base = `/organisations/${slug}/applications`;
    const list = async () => (await agent.get(base)).body.applications;
    const [{ id }] = await list();
    const url = `${base}/${id}`;
    await agent.post(`${url}/notes`).send({ body: "Amara seems thoughtful." }).expect(201);

    await agent.patch(`/organisations/${slug}`).send({}).expect(400);
    await agent.patch(`/organisations/${slug}`).send({ fairReview: true }).expect(204);

    const everything = async () =>
      JSON.stringify([
        await list(),
        (await agent.get(`${base}?awaitingReply=1`)).body,
        (await agent.get(url)).body,
        (await agent.get(`${url}/activity`)).body,
        (await agent.get(`${url}/cv-text`)).body,
        (await agent.get(`${url}/evidence`)).body,
      ]);
    const hidden = await everything();
    expect(hidden).not.toMatch(/amara|okafor|0803/i);
    expect(hidden).toContain("Taught maths for five years");
    expect(hidden).toContain("I love teaching");
    expect((await agent.get(`${url}/evidence`)).body).toMatchObject({
      cvReadable: true,
      requirements: [
        { status: "found", source: "cv" },
        { status: "found", source: "message" },
      ],
    });
    expect((await list())[0]).toMatchObject({ hidden: true, name: `Candidate ${id.slice(0, 4).toUpperCase()}` });
    await agent.get(`${url}/cv`).expect(403);

    // A message can be sent without ever seeing the name.
    outbox.length = 0;
    await agent
      .post(`${url}/messages`)
      .send({ lastContactedAt: null, subject: "Hello {name}", body: "Dear {name}, thank you." })
      .expect(201);
    expect(outbox[0]).toMatchObject({ to: "amara@example.com", subject: "Hello Amara" });
    expect(outbox[0]!.text).toContain("Dear Amara, thank you.");
    expect(await everything()).not.toMatch(/amara|okafor/i);

    await agent.post(`${url}/stage`).send({ from: "applied", to: "shortlisted" }).expect(204);
    expect((await agent.get(url)).body.application).toMatchObject({ hidden: false, name: "Amara Okafor" });
    await agent.get(`${url}/cv`).expect(200);
  });
});
