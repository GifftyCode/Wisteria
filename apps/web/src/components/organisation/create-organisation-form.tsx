"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/auth/field";
import { SelectField } from "@/components/auth/select-field";
import { Button } from "@/components/ui/button";
import { authContent } from "@/content/auth";
import { onboarding } from "@/content/onboarding";
import { postJson, type ApiError } from "@/lib/api";

export function CreateOrganisationForm({ countries }: { countries: { value: string; label: string }[] }) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const [currency, setCurrency] = useState(onboarding.fallbackCurrency);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const failure = await postJson("/organisations", {
      ...Object.fromEntries(new FormData(event.currentTarget)),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });

    if (failure) {
      setError(failure);
      setPending(false);
      return;
    }
    router.replace(authContent.home);
    router.refresh();
  }

  const fieldError = (name: string) => error?.fields[name]?.[0];

  return (
    <form method="post" onSubmit={submit} noValidate className="mt-8 space-y-5">
      {error && (
        <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          {error.message}
        </p>
      )}
      <Field label="Company name" name="name" autoComplete="organization" required error={fieldError("name")} />
      <SelectField
        label="Country"
        name="country"
        defaultValue=""
        placeholder="Choose a country"
        options={countries}
        onChange={(event) =>
          setCurrency(onboarding.currencyByCountry[event.target.value] ?? onboarding.fallbackCurrency)
        }
        error={fieldError("country")}
      />
      <SelectField
        label="Company size"
        name="size"
        defaultValue=""
        placeholder="Choose a size"
        options={onboarding.companySizes}
        error={fieldError("size")}
      />
      <SelectField
        label="Salary currency"
        name="currency"
        value={currency}
        onChange={(event) => setCurrency(event.target.value)}
        options={onboarding.currencies}
        error={fieldError("currency")}
      />
      <Field label="Industry (optional)" name="industry" error={fieldError("industry")} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? onboarding.pending : onboarding.action}
      </Button>
    </form>
  );
}
