import { apiUrl } from "./api-url";

export type TrackerStep = "received" | "review" | "interview" | "decision";
export type Outcome = "hired" | "not_going_forward" | "withdrawn";

export type CandidateOffer = {
  salary: number;
  currency: string;
  salaryPeriod: "month" | "year";
  startDate: string | null;
  expiresOn: string;
  terms: string | null;
  status: "sent" | "accepted" | "declined" | "withdrawn" | "expired";
};

export type Tracked = {
  offer: CandidateOffer | null;
  company: { name: string; slug: string; brandColour: string | null; logo: string | null };
  jobTitle: string;
  appliedAt: string;
  timeZone: string;
  replyDueAt: string | null;
  step: TrackerStep;
  outcome: Outcome | null;
};

/** Null means the link is not one of ours, or the application has been deleted. */
export async function getTracked(id: string, signature: string): Promise<Tracked | null> {
  const path = `/track/${encodeURIComponent(id)}/${encodeURIComponent(signature)}`;
  const res = await fetch(`${apiUrl}${path}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Request to the tracker failed (${res.status})`);
  return (await res.json()) as Tracked;
}

/** The four steps with each one marked. A closed application marks none as current. */
export function journeyStates(step: TrackerStep, outcome: Outcome | null) {
  const order: TrackerStep[] = ["received", "review", "interview", "decision"];
  const at = order.indexOf(step);
  return order.map((name, index) => ({
    name,
    state: index < at || (index === at && outcome) ? ("done" as const) : index === at ? ("now" as const) : ("next" as const),
  }));
}
