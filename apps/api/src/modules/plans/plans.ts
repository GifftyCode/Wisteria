/**
 * What each plan allows. `null` means no limit.
 * The pricing page states these numbers too (apps/web/src/lib/pricing.ts); a test keeps the two in step.
 */
export const plans = {
  trial: { name: "Free trial", jobs: 1, members: 2 },
  starter: { name: "Starter", jobs: 3, members: 3 },
  growth: { name: "Growth", jobs: 15, members: 10 },
  business: { name: "Business", jobs: 50, members: 30 },
  agency: { name: "Agency", jobs: null, members: null },
  enterprise: { name: "Enterprise", jobs: null, members: null },
} as const satisfies Record<string, { name: string; jobs: number | null; members: number | null }>;

export type PlanKey = keyof typeof plans;
export const planKeys = Object.keys(plans) as [PlanKey, ...PlanKey[]];

export const trialDays = 14;
