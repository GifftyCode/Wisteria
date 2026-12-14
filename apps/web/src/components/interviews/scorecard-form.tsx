"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TextareaField } from "@/components/auth/textarea-field";
import { Button } from "@/components/ui/button";
import { notCovered, recommendations, scorecardHint, scores } from "@/content/interviews";
import { request, type ApiError } from "@/lib/api";

const choice =
  "cursor-pointer rounded-full border border-lilac bg-petal px-3 py-1.5 text-sm font-medium has-checked:border-plum has-checked:bg-lilac has-focus-visible:ring-4 has-focus-visible:ring-lilac";

export function ScorecardForm({ path, criteria }: { path: string; criteria: string[] }) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await request(path, "POST", {
      scores: criteria.map((_, index) => (form.get(`score-${index}`) ? Number(form.get(`score-${index}`)) : null)),
      recommendation: form.get("recommendation"),
      notes: form.get("notes"),
    });
    setPending(false);
    setError(error);
    if (!error) router.refresh();
  }

  return (
    <form method="post" onSubmit={send} noValidate className="space-y-6">
      {criteria.map((criterion, index) => (
        <fieldset key={criterion}>
          <legend className="mb-2 text-sm font-semibold">{criterion}</legend>
          <div className="flex flex-wrap gap-2">
            {[...scores, notCovered].map((label, score) => (
              <label key={label} className={choice}>
                <input
                  type="radio"
                  name={`score-${index}`}
                  value={label === notCovered ? "" : score + 1}
                  defaultChecked={label === notCovered}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Would you hire them?</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(recommendations).map(([value, { label }]) => (
            <label key={value} className={choice}>
              <input type="radio" name="recommendation" value={value} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
        {error?.fields.recommendation && (
          <p className="mt-1.5 text-sm text-[#a33b62]">{error.fields.recommendation[0]}</p>
        )}
      </fieldset>
      <TextareaField
        label="Notes (optional)"
        name="notes"
        rows={4}
        maxLength={3000}
        hint="Write what you saw. Candidates may ask for a copy of what is written about them."
        error={error?.fields.notes?.[0]}
      />
      <p className="text-sm text-muted">{scorecardHint}</p>
      {error && Object.keys(error.fields).length === 0 && (
        <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          {error.message}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        Send scorecard
      </Button>
    </form>
  );
}
