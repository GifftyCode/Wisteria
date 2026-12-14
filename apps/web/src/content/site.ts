/**
 * Page layout and navigation.
 * Reorder `sections` to reorder the landing page, or remove an entry to hide that section.
 * Header links follow this list, so a hidden section never leaves a dead link.
 */
export const sections = ["features", "how-it-works", "pricing"] as const;

export type SectionId = (typeof sections)[number];

export const navLinks: Record<SectionId, { label: string; showFrom: "sm" | "lg" }> = {
  features: { label: "Features", showFrom: "sm" },
  "how-it-works": { label: "How it works", showFrom: "lg" },
  pricing: { label: "Pricing", showFrom: "sm" },
};

export const signInLink = { label: "Sign in", href: "/login" };

export const headerAction = { label: "See it work", href: "#evidence-lens" };

/** Footer links. The pages' words are in `content/legal.ts`. */
export const legalLinks = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];
