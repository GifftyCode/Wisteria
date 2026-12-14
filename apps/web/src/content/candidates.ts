import type { ApplicationSummary } from "@/lib/session";

export const stageLabels: Record<ApplicationSummary["stage"], string> = {
  applied: "Applied",
  screening: "Screening",
  shortlisted: "Shortlisted",
  assessment: "Assessment",
  interview: "Interview",
  final_review: "Final review",
  offer: "Offer",
  hired: "Hired",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
  on_hold: "On hold",
};

export type Stage = ApplicationSummary["stage"];

export const fairReview = {
  title: "Fair Review",
  about:
    "Hides names, contact details and CV files while candidates are in Applied or Screening. The words of each CV are shown with identifying details taken out.",
  notice:
    "Fair Review is on. Who this is will show once they are shortlisted or ruled out. Details are removed automatically, so something may occasionally slip through.",
  unreadable: "The words in this CV cannot be read here. It will be available to download once they are shortlisted.",
};

/** The board, in order. Reorder here; names are in `stageLabels` above. */
export const activeStages: Stage[] = [
  "applied",
  "screening",
  "shortlisted",
  "assessment",
  "interview",
  "final_review",
  "offer",
  "hired",
];

export const inactiveStages: Stage[] = ["on_hold", "rejected", "withdrawn"];

export const stageOptions = [...activeStages, ...inactiveStages].map((value) => ({ value, label: stageLabels[value] }));

export const evidenceLens = {
  title: "Evidence Lens",
  about: "What this role asks for, beside what they wrote. It matches words, not meaning, so read the CV before you decide.",
  unreadable: "Their CV cannot be read here, so only their message was checked.",
  statuses: {
    found: { label: "Found", tone: "sage" },
    unclear: { label: "Unclear", tone: "honey" },
    missing: { label: "Not found", tone: "blush" },
  },
  sources: { cv: "From their CV", message: "From their message" },
} as const;
