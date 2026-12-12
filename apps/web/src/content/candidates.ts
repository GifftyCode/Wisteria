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
