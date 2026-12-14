import { describe, expect, it } from "vitest";
import { findEvidence } from "../src/modules/applications/evidence.js";

const cv = [
  "Frontend Engineer, Brightpath, 2022 to 2026",
  "Built a React design system used by four product teams.",
  "Managed two junior developers.",
  "Skills: TypeScript, CSS, accessibility",
  "I am keen to learn Kubernetes.",
  "Integrated REST services for billing.",
].join("\n");

const one = (requirement: string, message: string | null = null) => findEvidence([requirement], cv, message)[0]!;

describe("the Evidence Lens", () => {
  it("quotes the line that supports a requirement", () => {
    expect(one("Strong React experience")).toMatchObject({
      status: "found",
      source: "cv",
      quote: "Built a React design system used by four product teams.",
    });
    expect(one("Managing developers").status).toBe("found");
    expect(one("React or Vue").status).toBe("found");
  });

  it("says unclear rather than guessing", () => {
    expect(one("TypeScript")).toMatchObject({ status: "unclear", note: expect.stringContaining("Listed") });
    expect(one("Kubernetes")).toMatchObject({ status: "unclear", note: expect.stringContaining("hope") });
    expect(one("REST APIs")).toMatchObject({ status: "unclear", note: expect.stringContaining("apis") });
    expect(one("3+ years of React").note).toContain("3 years");
    expect(one("At least 3 years experience")).toMatchObject({ status: "unclear", quote: expect.stringContaining("2022") });
  });

  it("reads their message too, and admits what it cannot find", () => {
    expect(one("Public speaking", "I love public speaking.")).toMatchObject({ status: "found", source: "message" });
    expect(one("Accessibility", "I build accessible forms.").quote).toBeTruthy();
    expect(one("Python")).toMatchObject({ status: "missing", quote: null });
    expect(findEvidence(["React"], null, null)[0]!.status).toBe("missing");
  });

  it("does not match one word inside another", () => {
    expect(one("Java").status).toBe("missing");
  });
});
