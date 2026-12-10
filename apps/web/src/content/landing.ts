/**
 * The words and sample data on the landing page.
 * Prices and plans live in `@/lib/pricing`; the product name lives in `@/lib/brand`.
 * All people shown here are made up.
 */
import type { BadgeTone } from "@/components/ui/badge";

export const hero = {
  eyebrow: "Recruitment, gently done",
  title: "Hire with care.",
  accent: "Decide with proof.",
  text: "One calm place to post jobs, meet candidates and make offers, where AI shows its evidence and your team makes every decision.",
  action: "Try the Evidence Lens",
  footnote: "No mystery match score. No automatic rejections.",
};

const cv = [
  { id: "dates", text: "Frontend Engineer, Brightpath · 2022 to 2026" },
  { id: "design-system", text: "Built a React design system used by four product teams." },
  { id: "api", text: "Integrated REST APIs for billing and scheduling." },
  { id: "mentor", text: "Mentored two junior developers." },
  { id: "skills", text: "Skills: React, TypeScript, CSS, accessibility." },
] as const;

type Requirement = {
  name: string;
  status: "found" | "unclear" | "missing";
  /** The CV line that supports this requirement, if any. */
  line: (typeof cv)[number]["id"] | null;
  note: string;
};

const requirements: Requirement[] = [
  { name: "React", status: "found", line: "design-system", note: "Shown in real project work." },
  { name: "3+ years", status: "found", line: "dates", note: "Four years in a frontend role." },
  { name: "TypeScript", status: "unclear", line: "skills", note: "Listed as a skill only. Worth asking about." },
  { name: "REST APIs", status: "found", line: "api", note: "Described under current role." },
  { name: "State management", status: "missing", line: null, note: "Nothing in the CV mentions it. Ask before assuming." },
];

export const evidenceLens = {
  role: "Senior React Developer",
  prompt: "Pick a requirement to see the proof.",
  candidate: { name: "Lena Kovac", initials: "LK", caption: "Sample candidate" },
  statusLabels: { found: "✓ Found", unclear: "? Unclear", missing: "– Not found" },
  requirements,
  cv,
};

const tasks: { text: string; tag: string; tone: BadgeTone }[] = [
  { text: "Reply to Tara about their application", tag: "Due today", tone: "blush" },
  { text: "Add your notes on Monday’s interview", tag: "5 minutes", tone: "honey" },
  { text: "Approve the offer for Jordan", tag: "Ready", tone: "sage" },
];

const journey: { step: string; detail: string; state: "done" | "now" | "next" }[] = [
  { step: "Application received", detail: "2 December", state: "done" },
  { step: "Reviewed by the team", detail: "5 December", state: "done" },
  { step: "Interview", detail: "You will hear from us by Friday", state: "now" },
  { step: "Decision", detail: "Expected within two weeks", state: "next" },
];

export const features = {
  title: "Calm for your team.",
  accent: "Kind to candidates.",
  text: "Four quiet ideas that change how hiring feels.",
  today: {
    title: "Today, not a dashboard",
    text: "Open to a short list of what needs you now. The charts are there when you want them.",
    tasks,
  },
  care: {
    title: "Candidate Care",
    text: "Set a reply promise once. You are nudged before anyone is left wondering.",
    promiseDays: 7,
    waiting: [
      { name: "Tara Mensah", days: 6 },
      { name: "Sam Idowu", days: 3 },
      { name: "Priya Shah", days: 1 },
    ],
  },
  tracker: {
    title: "Open Door tracker",
    text: "Candidates see where they stand and when they will next hear from you.",
    journey,
  },
  fairReview: {
    title: "Fair Review",
    text: "One switch hides names and schools while you screen, so the work speaks first. Try it.",
    /** Fields marked `hidden` are masked while the switch is on. */
    candidate: [
      { label: "Name", value: "Amara Okafor", hidden: true },
      { label: "School", value: "University of Lagos", hidden: true },
      { label: "Experience", value: "5 years in people operations", hidden: false },
      { label: "Strength", value: "Rebuilt onboarding for 120 staff", hidden: false },
    ],
  },
};

export const howItWorks = {
  title: "From open role",
  accent: "to warm welcome.",
  text: "Four steps, one gentle thread.",
  steps: [
    {
      title: "Open the role",
      text: "Describe the job once, agree what really matters and publish it to your own careers page.",
      outcome: "Your team agrees the requirements first",
    },
    {
      title: "Welcome applicants",
      text: "Every application lands in one place, and each person is told what happens next.",
      outcome: "Nobody applies into silence",
    },
    {
      title: "Decide together",
      text: "Review the evidence, interview with shared scorecards and compare notes side by side.",
      outcome: "Reasons are recorded, not just verdicts",
    },
    {
      title: "Make the offer",
      text: "Approve, send and track the offer, then let everyone else know with kindness.",
      outcome: "Everyone gets an answer",
    },
  ],
};

export const pricingSection = {
  title: "Simple plans",
  accent: "that grow with you.",
  text: "Pay in the currency that suits you. Change plans whenever you need to.",
  highlightLabel: "Recommended",
};

export const closing = {
  title: "Every candidate deserves an answer.",
  text: "Give your team a calmer way to hire, and give people a kinder way to apply.",
  /** Used once `links.signup` is set in `@/lib/pricing`; until then the button points to the demo. */
  signupAction: "Start your free trial",
  demoAction: { label: "Try the Evidence Lens", href: "#evidence-lens" },
};
