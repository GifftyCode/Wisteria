"use client";

import { useState } from "react";
import { features } from "@/content/landing";

export function FairReviewDemo() {
  const [fair, setFair] = useState(true);

  return (
    <div className="rounded-2xl bg-mist p-5">
      <button
        type="button"
        role="switch"
        aria-checked={fair}
        onClick={() => setFair((on) => !on)}
        className="group mb-4 flex w-full items-center justify-between gap-3 rounded-full text-sm font-semibold"
      >
        {features.fairReview.title}
        <span className="flex h-7 w-12 items-center rounded-full bg-muted p-1 transition-colors duration-200 group-aria-checked:bg-plum">
          <span className="size-5 rounded-full bg-petal transition-transform duration-200 group-aria-checked:translate-x-5" />
        </span>
      </button>
      <dl className="space-y-3 text-sm">
        {features.fairReview.candidate.map((field) => (
          <div key={field.label} className="flex items-center justify-between gap-4">
            <dt className="text-muted">{field.label}</dt>
            <dd className="text-right font-medium">
              {fair && field.hidden ? (
                <span className="inline-block h-3 w-28 rounded-full bg-lilac align-middle">
                  <span className="sr-only">Hidden</span>
                </span>
              ) : (
                field.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
