"use client";

import { useState, useSyncExternalStore } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
        {plan.highlighted && <Badge tone="blush">Recommended</Badge>}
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
    <section id="pricing" aria-labelledby="pricing-title" className="mx-auto max-w-6xl scroll-mt-8 px-6 pb-28">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <h2 id="pricing-title" className="text-balance font-display text-4xl font-semibold leading-tight sm:text-5xl">
          Simple plans <span className="block italic text-plum">that grow with you.</span>
        </h2>
        <p className="mt-4 text-lg text-muted">Pay in the currency that suits you. Change plans whenever you need to.</p>
      </div>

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
    </section>
  );
}
