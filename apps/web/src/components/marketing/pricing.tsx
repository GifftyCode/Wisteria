"use client";

import { useState, useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { pricingSection } from "@/content/landing";
import {
  annualMonthsCharged,
  currencies,
  currencyByTimeZone,
  defaultCurrency,
  formatMoney,
  links,
  plans,
  priceFor,
  type Billing,
  type Currency,
  type Plan,
} from "@/lib/pricing";
import { Section } from "./section";

const subscribe = () => () => {};
const localCurrency = () => currencyByTimeZone[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? defaultCurrency;
const serverCurrency = () => defaultCurrency;

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: [T, string][];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full border border-lilac bg-petal p-1">
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="rounded-full px-5 py-2 text-sm font-semibold text-muted transition-colors duration-200 aria-pressed:bg-plum aria-pressed:text-white"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function PlanCard({ plan, currency, billing }: { plan: Plan; currency: Currency; billing: Billing }) {
  const { price } = plan;
  const custom = price === "custom";
  const href = custom ? links.sales : links.signup;
  const action = custom ? "Contact sales" : price === "trial" ? "Start free trial" : "Choose " + plan.name;
  const variant = plan.highlighted ? "primary" : "secondary";

  return (
    <Card className={`flex flex-col ${plan.highlighted ? "border-2 border-plum bg-linear-to-b from-lilac to-petal to-40%" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-2xl font-semibold">{plan.name}</h3>
        {plan.highlighted && <Badge tone="blush">{pricingSection.highlightLabel}</Badge>}
      </div>
      <p className="text-sm text-muted">{plan.audience}</p>
      <p className="mt-5 flex min-h-12 flex-wrap items-baseline gap-x-2">
        <span className="font-display text-4xl font-semibold">
          {custom ? "Let’s talk" : formatMoney(price === "trial" ? 0 : priceFor(price[currency], billing), currency)}
        </span>
        {typeof price !== "string" && <span className="text-sm text-muted">/ {billing === "annual" ? "year" : "month"}</span>}
      </p>
      <ul className="my-6 space-y-2 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2">
            <span aria-hidden="true" className="font-bold text-plum">
              ✓
            </span>
            {feature}
          </li>
        ))}
        {plan.comingSoon?.map((feature) => (
          <li key={feature} className="flex gap-2 text-muted">
            <span aria-hidden="true">○</span>
            <span>
              {feature} <span className="text-xs">(coming soon)</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-auto">
        {href ? (
          <a href={href} className={buttonClasses(variant, "w-full text-center")}>
            {action}
          </a>
        ) : (
          <Button variant={variant} className="w-full" disabled>
            Opening soon
          </Button>
        )}
      </div>
    </Card>
  );
}

export function Pricing() {
  const detected = useSyncExternalStore(subscribe, localCurrency, serverCurrency);
  const [chosen, setChosen] = useState<Currency | null>(null);
  const [billing, setBilling] = useState<Billing>("monthly");
  const currency = chosen ?? detected;
  const freeMonths = 12 - annualMonthsCharged;

  return (
    <Section
      id="pricing"
      title={pricingSection.title}
      accent={pricingSection.accent}
      text={pricingSection.text}
      headingClassName="mb-10"
    >
      <div className="mb-10 flex flex-wrap items-center justify-center gap-3">
        <Choice<Billing>
          label="Billing period"
          value={billing}
          onChange={setBilling}
          options={[
            ["monthly", "Monthly"],
            ["annual", "Annual"],
          ]}
        />
        <Choice<Currency>
          label="Currency"
          value={currency}
          onChange={setChosen}
          options={(Object.keys(currencies) as Currency[]).map((code) => [code, `${currencies[code].symbol} ${code}`])}
        />
        {freeMonths > 0 && <Badge tone="sage">Annual: {freeMonths} months free</Badge>}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => (
          <PlanCard key={plan.name} plan={plan} currency={currency} billing={billing} />
        ))}
      </div>
    </Section>
  );
}
