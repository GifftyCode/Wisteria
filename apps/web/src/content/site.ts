/**
 * Page layout and navigation.
 * Reorder `sections` to reorder the landing page, or remove an entry to hide that section.
 * Header links follow this list, so a hidden section never leaves a dead link.
 */
export const sections = ["features", "how-it-works", "pricing"] as const;

export type SectionId = (typeof sections)[number];

export const navLinks: Record<SectionId, { label: string; showFrom: "sm" | "md" }> = {
  features: { label: "Features", showFrom: "sm" },
  "how-it-works": { label: "How it works", showFrom: "md" },
  pricing: { label: "Pricing", showFrom: "sm" },
};

export const headerAction = { label: "See it work", href: "#evidence-lens" };

/** Footer links such as privacy and terms. Add entries once those pages exist. */
export const legalLinks: { label: string; href: string }[] = [];
