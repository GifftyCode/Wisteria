/** The screen where a new user sets up their company. */
export const onboarding = {
  title: "Set up your company",
  subtitle: "This creates your private workspace. You can invite your team later.",
  action: "Create workspace",
  pending: "Creating your workspace…",
  companySizes: [
    { value: "1-10", label: "1 to 10 people" },
    { value: "11-50", label: "11 to 50 people" },
    { value: "51-200", label: "51 to 200 people" },
    { value: "201-1000", label: "201 to 1,000 people" },
    { value: "1000+", label: "More than 1,000 people" },
  ],
  currencies: [
    { value: "NGN", label: "Naira (₦)" },
    { value: "USD", label: "US dollar ($)" },
    { value: "GBP", label: "British pound (£)" },
    { value: "EUR", label: "Euro (€)" },
    { value: "CAD", label: "Canadian dollar (CA$)" },
  ],
  /** Picking a country suggests its currency; it can still be changed. */
  currencyByCountry: { NG: "NGN", US: "USD", GB: "GBP", CA: "CAD", IE: "EUR", DE: "EUR", FR: "EUR" } as Record<
    string,
    string
  >,
  fallbackCurrency: "USD",
};
