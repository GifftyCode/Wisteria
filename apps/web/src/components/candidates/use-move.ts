"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Stage } from "@/content/candidates";
import { request } from "@/lib/api";

/** Moves a candidate, then reloads so the screen matches the server either way. */
export function useMove(slug: string, onOptimistic?: (id: string, to: Stage) => void) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function move(id: string, from: Stage, to: Stage) {
    if (from === to) return;
    setError(null);
    startTransition(async () => {
      onOptimistic?.(id, to);
      const { error } = await request(`/organisations/${slug}/applications/${id}/stage`, "POST", { from, to });
      startTransition(() => {
        setError(error?.message ?? null);
        router.refresh();
      });
    });
  }

  return { move, error, pending };
}
