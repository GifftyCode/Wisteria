"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { request } from "@/lib/api";

export function CancelInterview({ path }: { path: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setPending(true);
    setError(null);
    const { error } = await request(path, "POST");
    setPending(false);
    setError(error?.message ?? null);
    if (!error) router.refresh();
  }

  if (!confirming) {
    return (
      <Button variant="ghost" className="px-3! py-1!" onClick={() => setConfirming(true)}>
        Cancel interview
      </Button>
    );
  }

  return (
    <div className="rounded-2xl bg-blush px-4 py-3">
      <p className="mb-2 text-sm font-medium">The panel will be emailed. The candidate will not, so tell them.</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={cancel} disabled={pending}>
          Yes, cancel it
        </Button>
        <Button variant="ghost" onClick={() => setConfirming(false)}>
          Keep
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
