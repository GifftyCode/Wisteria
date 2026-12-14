import { describe, expect, it } from "vitest";
import { fillTemplate, suggestedTemplate } from "../src/content/care";
import { replyDue } from "../src/lib/reply";

describe("reply dates", () => {
  const lagos = "Africa/Lagos";
  const now = new Date("2026-12-13T09:00:00Z");

  it("counts calendar days where the company is", () => {
    expect(replyDue("2026-12-11T12:00:00Z", now, lagos)).toMatchObject({ label: "2 days overdue", tone: "blush" });
    expect(replyDue("2026-12-13T20:00:00Z", now, lagos).label).toBe("Reply due today");
    // 23:30 in London is already tomorrow in Lagos.
    expect(replyDue("2026-12-13T23:30:00Z", now, lagos).label).toBe("Reply due tomorrow");
    expect(replyDue("2026-12-20T09:00:00Z", now, lagos).label).toBe("Reply due in 7 days");
  });
});

describe("message templates", () => {
  it("fills in names and leaves the sender's parts alone", () => {
    const values = { name: "Tara", job: "Teacher", company: "Hiring Co", when: "Friday", where: "Room 2" };
    expect(fillTemplate("{name}, {job} at {company}: {when}, {where} [other]", values)).toBe(
      "Tara, Teacher at Hiring Co: Friday, Room 2 [other]",
    );
    expect(suggestedTemplate("rejected")).toBe("rejection");
    expect(suggestedTemplate("applied")).toBe("update");
  });
});
