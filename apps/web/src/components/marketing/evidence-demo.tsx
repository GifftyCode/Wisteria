"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const statuses = {
  found: { label: "✓ Found", tone: "sage", mark: "bg-sage" },
  unclear: { label: "? Unclear", tone: "honey", mark: "bg-honey" },
  missing: { label: "– Not found", tone: "blush", mark: "bg-blush" },
} as const;

const requirements: {
  name: string;
  status: keyof typeof statuses;
  line: string | null;
  note: string;
}[] = [
  { name: "React", status: "found", line: "design-system", note: "Shown in real project work." },
  { name: "3+ years", status: "found", line: "dates", note: "Four years in a frontend role." },
  { name: "TypeScript", status: "unclear", line: "skills", note: "Listed as a skill only. Worth asking about." },
  { name: "REST APIs", status: "found", line: "api", note: "Described under current role." },
  { name: "State management", status: "missing", line: null, note: "Nothing in the CV mentions it. Ask before assuming." },
];

const cv = [
  { id: "dates", text: "Frontend Engineer, Brightpath · 2022 to 2026" },
  { id: "design-system", text: "Built a React design system used by four product teams." },
  { id: "api", text: "Integrated REST APIs for billing and scheduling." },
  { id: "mentor", text: "Mentored two junior developers." },
  { id: "skills", text: "Skills: React, TypeScript, CSS, accessibility." },
];

export function EvidenceDemo() {
  const [selected, setSelected] = useState(0);
  const current = requirements[selected]!;

  return (
    <Card className="grid gap-6 border border-lilac text-left md:grid-cols-[1fr_1.15fr] md:p-8">
      <div>
        <h2 className="font-display text-xl font-semibold">Senior React Developer</h2>
        <p className="mb-4 text-sm text-muted">Pick a requirement to see the proof.</p>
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
                <Badge tone={statuses[requirement.status].tone}>{statuses[requirement.status].label}</Badge>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col rounded-2xl bg-mist p-5">
        <div className="mb-4 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-lilac text-sm font-bold">LK</span>
          <div>
            <p className="font-semibold">Lena Kovac</p>
            <p className="text-xs text-muted">Sample candidate</p>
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
