import { cookies } from "next/headers";
import { apiUrl } from "./api-url";
import type { Outcome, TrackerStep } from "./tracker";
import { workspaceCookie } from "./workspace";

export type User = { id: string; name: string; email: string; emailVerified: boolean };

export type Insights = {
  applications: number;
  /** Medians, in days. Null when there is nothing to measure yet. */
  daysToHire: number | null;
  daysToFirstReply: number | null;
  replied: number;
  offers: { accepted: number; declined: number };
  funnel: { step: "applied" | "shortlisted" | "interview" | "offer" | "hired"; count: number }[];
  jobs: { id: string; title: string; applications: number; hired: number; daysToHire: number | null }[];
};

type Trial = { over: boolean; daysLeft: number };

export type PlanUsage = {
  name: string;
  trial: Trial | null;
  jobs: { used: number; limit: number | null };
  members: { used: number; invited: number; limit: number | null };
};

export type Organisation = {
  id: string;
  name: string;
  slug: string;
  industry: string | null;
  size: string;
  country: string;
  currency: string;
  timeZone: string;
  replyDays: number | null;
  fairReview: boolean;
  brandColour: string | null;
  about: string | null;
  /** A path under /api, or null. */
  logo: string | null;
  /** Null once the company is on a paid plan. */
  trial: Trial | null;
  role: "owner" | "hr_admin" | "recruiter" | "hiring_manager" | "interviewer";
  permissions: ("members:read" | "members:manage" | "owners:manage" | "jobs:read" | "jobs:manage" | "applications:read" | "applications:manage" | "applications:move" | "settings:manage" | "offers:approve")[];
};

export type Job = {
  id: string;
  title: string;
  department: string | null;
  employmentType: "full_time" | "part_time" | "contract" | "internship" | "temporary" | "freelance";
  workArrangement: "on_site" | "remote" | "hybrid";
  experienceLevel: "entry" | "mid" | "senior" | "lead";
  country: string | null;
  city: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string;
  salaryPeriod: "month" | "year";
  description: string;
  requirements: string[];
  positions: number;
  closesOn: string | null;
  status: "draft" | "published" | "closed";
  publishedAt: string | null;
};

export type ApplicationSummary = {
  id: string;
  jobId: string;
  jobTitle: string;
  name: string;
  email: string;
  stage:
    | "applied"
    | "screening"
    | "shortlisted"
    | "assessment"
    | "interview"
    | "final_review"
    | "offer"
    | "hired"
    | "rejected"
    | "withdrawn"
    | "on_hold";
  stageChangedAt: string;
  createdAt: string;
  replyDueAt: string | null;
  lastContactedAt: string | null;
  /** Fair Review is withholding who this is. */
  hidden: boolean;
};

export type Application = ApplicationSummary & {
  phone: string | null;
  link: string | null;
  coverLetter: string | null;
  cvName: string;
  cvSize: number;
  consentText: string;
  consentedAt: string;
  tracker: { step: TrackerStep; outcome: Outcome | null; url: string | null };
};

export type Note = { id: string; body: string; authorId: string | null; author: string | null; createdAt: string };

export type StageChange = {
  id: string;
  fromStage: ApplicationSummary["stage"];
  toStage: ApplicationSummary["stage"];
  by: string | null;
  createdAt: string;
};

export type SentMessage = { id: string; subject: string; body: string; by: string | null; createdAt: string };

export type Evidence = {
  requirement: string;
  status: "found" | "unclear" | "missing";
  quote: string | null;
  source: "cv" | "message" | null;
  note: string;
};

type InterviewBase = {
  id: string;
  applicationId: string | null;
  startsAt: string;
  durationMinutes: number;
  mode: "video" | "phone" | "in_person";
  location: string;
  status: "scheduled" | "cancelled";
};

export type PanelMember = { userId: string; name: string; sent: boolean };

export type ApplicationInterview = InterviewBase & { panel: PanelMember[] };

export type MyInterview = InterviewBase & { candidate: string; jobTitle: string; sent: boolean };

export type Recommendation = "strong_yes" | "yes" | "no" | "strong_no";

export type Scorecard = {
  userId: string;
  name: string;
  ratings: { criterion: string; score: number | null }[];
  recommendation: Recommendation;
  notes: string | null;
};

export type InterviewView = InterviewBase & {
  jobTitle: string;
  candidate: string;
  cvAvailable: boolean;
  coverLetter: string | null;
  criteria: string[];
  panel: PanelMember[];
  onPanel: boolean;
  /** Colleagues' scorecards are held back until you send yours. */
  locked: boolean;
  scorecards: Scorecard[];
};

export type Offer = {
  id: string;
  salary: number;
  currency: string;
  salaryPeriod: "month" | "year";
  startDate: string | null;
  expiresOn: string;
  terms: string | null;
  status: "draft" | "pending_approval" | "approved" | "sent" | "accepted" | "declined" | "withdrawn";
  signedName: string | null;
  declineReason: string | null;
};

export type Member = { userId: string; name: string; email: string; role: Organisation["role"] };

export type Invitation = { id: string; email: string; role: Organisation["role"]; expiresAt: string };

/** GETs from the API as the visitor. Null means not signed in, or (with `missingIsNull`) not found. */
async function getAsVisitor<T>(path: string, { missingIsNull = false } = {}): Promise<T | null> {
  const session = (await cookies()).get("session");
  if (!session) return null;

  const res = await fetch(`${apiUrl}${path}`, {
    headers: { cookie: `session=${encodeURIComponent(session.value)}` },
    cache: "no-store",
  });
  if (res.status === 401 || (missingIsNull && res.status === 404)) return null;
  if (!res.ok) throw new Error(`Request to ${path} failed (${res.status})`);
  return (await res.json()) as T;
}

/** The signed-in user, for server components. */
export async function getCurrentUser() {
  return (await getAsVisitor<{ user: User }>("/auth/me"))?.user ?? null;
}

/** The organisations the signed-in user belongs to, oldest membership first. */
export async function getOrganisations() {
  return (await getAsVisitor<{ organisations: Organisation[] }>("/organisations"))?.organisations ?? [];
}

/** The company the visitor is working in: their last choice if they still belong to it. */
export async function getWorkspace() {
  const organisations = await getOrganisations();
  const chosen = (await cookies()).get(workspaceCookie)?.value;
  return { organisations, current: organisations.find((item) => item.slug === chosen) ?? organisations[0] };
}

export async function getInsights(slug: string, period: string) {
  const path = `/organisations/${slug}/insights?period=${encodeURIComponent(period)}`;
  return (await getAsVisitor<{ insights: Insights }>(path))?.insights ?? null;
}

export async function getPlan(slug: string) {
  return (await getAsVisitor<{ plan: PlanUsage }>(`/organisations/${slug}/plan`))?.plan ?? null;
}

export async function getMembers(slug: string) {
  return (await getAsVisitor<{ members: Member[] }>(`/organisations/${slug}/members`))?.members ?? [];
}

export async function getInvitations(slug: string) {
  return (await getAsVisitor<{ invitations: Invitation[] }>(`/organisations/${slug}/invitations`))?.invitations ?? [];
}

export async function getJobs(slug: string) {
  return (await getAsVisitor<{ jobs: Job[] }>(`/organisations/${slug}/jobs`))?.jobs ?? [];
}

export async function getJob(slug: string, id: string) {
  const path = `/organisations/${slug}/jobs/${encodeURIComponent(id)}`;
  return (await getAsVisitor<{ job: Job }>(path, { missingIsNull: true }))?.job ?? null;
}

export async function getApplications(slug: string, filter: { jobId?: string; awaitingReply?: boolean } = {}) {
  const query = new URLSearchParams();
  if (filter.jobId) query.set("jobId", filter.jobId);
  if (filter.awaitingReply) query.set("awaitingReply", "1");
  const path = `/organisations/${slug}/applications${query.size ? `?${query}` : ""}`;
  return (await getAsVisitor<{ applications: ApplicationSummary[] }>(path))?.applications ?? [];
}

export async function getApplication(slug: string, id: string) {
  const path = `/organisations/${slug}/applications/${encodeURIComponent(id)}`;
  return (await getAsVisitor<{ application: Application }>(path, { missingIsNull: true }))?.application ?? null;
}

/** Null when the file's words cannot be read. */
export async function getCvText(slug: string, id: string) {
  const path = `/organisations/${slug}/applications/${encodeURIComponent(id)}/cv-text`;
  return (await getAsVisitor<{ text: string | null }>(path))?.text ?? null;
}

export async function getEvidence(slug: string, id: string) {
  const path = `/organisations/${slug}/applications/${encodeURIComponent(id)}/evidence`;
  return getAsVisitor<{ cvReadable: boolean; requirements: Evidence[] }>(path);
}

export async function getApplicationInterviews(slug: string, id: string) {
  const path = `/organisations/${slug}/applications/${encodeURIComponent(id)}/interviews`;
  return (await getAsVisitor<{ interviews: ApplicationInterview[] }>(path))?.interviews ?? [];
}

export async function getMyInterviews(slug: string) {
  return (await getAsVisitor<{ interviews: MyInterview[] }>(`/organisations/${slug}/interviews`))?.interviews ?? [];
}

export async function getInterview(slug: string, id: string) {
  const path = `/organisations/${slug}/interviews/${encodeURIComponent(id)}`;
  return (await getAsVisitor<{ interview: InterviewView }>(path, { missingIsNull: true }))?.interview ?? null;
}

export async function getOffer(slug: string, id: string) {
  const path = `/organisations/${slug}/applications/${encodeURIComponent(id)}/offer`;
  return getAsVisitor<{ offer: Offer | null; stillWaiting: number; jobId: string }>(path);
}

export async function getOffersToApprove(slug: string) {
  type Waiting = { applicationId: string; name: string; jobTitle: string };
  return (await getAsVisitor<{ offers: Waiting[] }>(`/organisations/${slug}/offers`))?.offers ?? [];
}

export async function getActivity(slug: string, id: string) {
  const path = `/organisations/${slug}/applications/${encodeURIComponent(id)}/activity`;
  return (
    (await getAsVisitor<{ history: StageChange[]; notes: Note[]; messages: SentMessage[] }>(path)) ?? {
      history: [],
      notes: [],
      messages: [],
    }
  );
}
