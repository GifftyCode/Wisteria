import type { applicationStage } from "../../db/schema.js";

type Stage = (typeof applicationStage.enumValues)[number];

export type CandidateStatus = {
  step: "received" | "review" | "interview" | "decision";
  outcome: "hired" | "not_going_forward" | "withdrawn" | null;
};

/** Stages the candidate is never shown. They keep seeing where they were before. */
const hidden: Stage[] = ["rejected", "on_hold", "withdrawn"];

const stepOf = (stage: Stage): CandidateStatus["step"] => {
  if (stage === "applied") return "received";
  if (stage === "interview" || stage === "final_review" || stage === "offer") return "interview";
  return "review";
};

/** What a candidate may know. A rejection appears only once someone has told them. */
export function candidateStatus(
  stage: Stage,
  decisionSharedAt: Date | null,
  /** Oldest first. */
  history: { fromStage: Stage; toStage: Stage }[],
): CandidateStatus {
  if (stage === "hired") return { step: "decision", outcome: "hired" };
  if (decisionSharedAt && stage !== "withdrawn") return { step: "decision", outcome: "not_going_forward" };

  const lastShown = hidden.includes(stage)
    ? ([...history].reverse().find((move) => hidden.includes(move.toStage) && !hidden.includes(move.fromStage))?.fromStage ??
      "applied")
    : stage;
  return { step: stepOf(lastShown), outcome: stage === "withdrawn" ? "withdrawn" : null };
}
