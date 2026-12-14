/**
 * Every price, plan and currency on the site comes from this file.
 *
 * The amounts are PLACEHOLDERS: set your real prices before launch.
 * Each currency is priced on its own (no exchange-rate conversion).
 * To add a currency, add it to `currencies`; TypeScript will then point to every plan that needs a price.
 */
export const currencies = {
  USD: { label: "US dollar", symbol: "$", locale: "en-US" },
  NGN: { label: "Naira", symbol: "₦", locale: "en-NG" },
} as const;

export type Currency = keyof typeof currencies;
export type Billing = "monthly" | "annual";

export const defaultCurrency: Currency = "USD";

/** Visitors in these time zones see this currency first. They can always switch. */
export const currencyByTimeZone: Record<string, Currency> = {
  "Africa/Lagos": "NGN",
};

/** Annual plans are charged as this many months (10 means two months free). */
export const annualMonthsCharged = 10;

/** Set these to switch on the buttons. While null, a button reads "Opening soon". */
export const links: { signup: string | null; sales: string | null } = {
  signup: "/signup",
  sales: null,
};

export type Plan = {
  name: string;
  audience: string;
  /** "trial" is free, "custom" is quoted by sales, otherwise the monthly price per currency. */
  price: Record<Currency, number> | "trial" | "custom";
  features: string[];
  /** Planned but not built. Move each into `features` only once customers can use it. */
  comingSoon?: string[];
  highlighted?: boolean;
};

export const plans: Plan[] = [
  {
    name: "Free trial",
    audience: "Small teams testing the platform",
    price: "trial",
    features: ["14 days", "1 active job", "2 team members"],
  },
  {
    name: "Starter",
    audience: "Small businesses",
    price: { USD: 29, NGN: 25_000 },
    features: ["3 active jobs", "3 team members", "Branded careers page", "Candidate Care"],
  },
  {
    name: "Growth",
    audience: "Growing companies",
    price: { USD: 99, NGN: 85_000 },
    features: ["15 active jobs", "10 team members", "Evidence Lens", "Interview scorecards"],
    highlighted: true,
  },
  {
    name: "Business",
    audience: "Established organisations",
    price: { USD: 249, NGN: 220_000 },
    features: ["50 active jobs", "30 team members"],
    comingSoon: ["Workflow automation", "Advanced analytics"],
  },
  {
    name: "Agency",
    audience: "Recruitment agencies",
    price: { USD: 199, NGN: 180_000 },
    features: ["Multiple client workspaces"],
    comingSoon: ["Client portal", "Placement tracking", "Your own branding"],
  },
  {
    name: "Enterprise",
    audience: "Large organisations",
    price: "custom",
    features: ["Dedicated support"],
    comingSoon: ["Single sign-on", "Custom permissions", "API access"],
  },
];

export function formatMoney(amount: number, currency: Currency) {
  return new Intl.NumberFormat(currencies[currency].locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** What the customer pays per billing period. */
export function priceFor(monthly: number, billing: Billing) {
  return billing === "annual" ? monthly * annualMonthsCharged : monthly;
}
