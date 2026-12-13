"use client";

import type { Stage } from "@/content/candidates";
import { StageSelect } from "./stage-select";
import { useMove } from "./use-move";

export function CandidateStage({ slug, id, stage }: { slug: string; id: string; stage: Stage }) {
  const { move, error, pending } = useMove(slug);

  return (
    <div className="w-full max-w-56">
      <p className="mb-1.5 text-sm font-semibold">Stage</p>
      <StageSelect label="Stage" value={stage} disabled={pending} onChange={(to) => move(id, stage, to)} />
      <p className="mt-1.5 text-xs text-muted">Moving someone does not email them.</p>
      {error && (
        <p role="alert" className="mt-2 rounded-2xl bg-blush px-4 py-2 text-sm font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
