import type { applicationStage } from "../../db/schema.js";

type Stage = (typeof applicationStage.enumValues)[number];

export const steps = ["applied", "shortlisted", "interview", "offer", "hired"] as const;

/** Which funnel step each stage belongs to. Stages that say nothing about progress are left out. */
const stepOf: Partial<Record<Stage, number>> = {
  applied: 0,
  screening: 0,
  shortlisted: 1,
  assessment: 1,
  interview: 2,
  final_review: 2,
  offer: 3,
  hired: 4,
};
const hiredStep = steps.indexOf("hired");

export type ApplicationFacts = {
  jobId: string;
  jobTitle: string;
  stage: Stage;
  appliedAt: Date;
  firstRepliedAt: Date | null;
  moves: { from: Stage; to: Stage; at: Date }[];
  offers: string[];
};

const dayMs = 86_400_000;

/** In days, to one decimal place. The median, so one unusually slow hire does not distort it. */
export function medianDays(durations: number[]) {
  if (durations.length === 0) return null;
  const sorted = [...durations].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const ms = sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
  return Math.round((ms / dayMs) * 10) / 10;
}

function furthestStep(application: ApplicationFacts) {
  const seen = [application.stage, ...application.moves.flatMap((move) => [move.from, move.to])];
  const furthest = Math.max(0, ...seen.map((stage) => stepOf[stage] ?? 0));
  // "Hired" only counts while it is still true. A hire that was undone got as far as an offer.
  return application.stage === "hired" ? hiredStep : Math.min(furthest, hiredStep - 1);
}

function timeToHire(application: ApplicationFacts) {
  if (application.stage !== "hired") return null;
  const hires = application.moves.filter((move) => move.to === "hired").map((move) => move.at.getTime());
  return hires.length ? Math.max(...hires) - application.appliedAt.getTime() : null;
}

const present = (values: (number | null)[]) => values.filter((value): value is number => value !== null);

export function summarise(list: ApplicationFacts[]) {
  const reached = steps.map(() => 0);
  for (const application of list) {
    // Reaching a step means having passed the ones before it, even if the team skipped them.
    for (let step = furthestStep(application); step >= 0; step--) reached[step]!++;
  }

  const offers = list.flatMap((application) => application.offers);
  const replies = present(list.map((a) => (a.firstRepliedAt ? a.firstRepliedAt.getTime() - a.appliedAt.getTime() : null)));

  const jobs = new Map<string, ApplicationFacts[]>();
  for (const application of list) {
    const group = jobs.get(application.jobId);
    if (group) group.push(application);
    else jobs.set(application.jobId, [application]);
  }

  return {
    applications: list.length,
    daysToHire: medianDays(present(list.map(timeToHire))),
    daysToFirstReply: medianDays(replies),
    replied: replies.length,
    offers: {
      accepted: offers.filter((status) => status === "accepted").length,
      declined: offers.filter((status) => status === "declined").length,
    },
    funnel: steps.map((step, index) => ({ step, count: reached[index]! })),
    jobs: [...jobs]
      .map(([id, group]) => ({
        id,
        title: group[0]!.jobTitle,
        applications: group.length,
        hired: group.filter((application) => application.stage === "hired").length,
        daysToHire: medianDays(present(group.map(timeToHire))),
      }))
      .sort((a, b) => b.applications - a.applications || a.title.localeCompare(b.title)),
  };
}
