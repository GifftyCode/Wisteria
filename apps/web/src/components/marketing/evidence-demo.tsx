"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { evidenceLens } from "@/content/landing";

const { requirements, cv, candidate, statusLabels } = evidenceLens;

const statuses = {
  found: { tone: "sage", mark: "bg-sage" },
  unclear: { tone: "honey", mark: "bg-honey" },
  missing: { tone: "blush", mark: "bg-blush" },
} as const;

export function EvidenceDemo() {
  const [selected, setSelected] = useState(0);
  const current = requirements[selected]!;

  return (
    <Card className="grid gap-6 border border-lilac text-left md:grid-cols-[1fr_1.15fr] md:p-8">
      <div>
        <h2 className="font-display text-xl font-semibold">{evidenceLens.role}</h2>
        <p className="mb-4 text-sm text-muted">{evidenceLens.prompt}</p>
        <ul className="space-y-2">
          {requirements.map((requirement, index) => (
            <li key={requirement.name}>
              <button
                type="button"
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-transparent bg-mist px-4 py-3 text-sm font-semibold transition-colors duration-200 hover:border-lilac aria-pressed:border-plum aria-pressed:bg-petal"
              >
                {requirement.name}
                <Badge tone={statuses[requirement.status].tone}>{statusLabels[requirement.status]}</Badge>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col rounded-2xl bg-mist p-5">
        <div className="mb-4 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-lilac text-sm font-bold">{candidate.initials}</span>
          <div>
            <p className="font-semibold">{candidate.name}</p>
            <p className="text-xs text-muted">{candidate.caption}</p>
          </div>
        </div>
        <ul className="space-y-2 text-sm leading-relaxed">
          {cv.map((line) => (
            <li key={line.id}>
              <span
                className={`rounded px-1.5 py-0.5 box-decoration-clone transition-colors duration-200 ${
                  line.id === current.line ? `font-semibold ${statuses[current.status].mark}` : "text-muted"
                }`}
              >
                {line.text}
              </span>
            </li>
          ))}
        </ul>
        <p aria-live="polite" className="mt-auto pt-5 text-sm font-medium">
          <span className="font-semibold">{current.name}:</span> {current.note}
        </p>
      </div>
    </Card>
  );
}
