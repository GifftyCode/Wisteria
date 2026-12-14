"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { tracker } from "@/content/tracker";
import { request } from "@/lib/api";

export function WithdrawApplication({ path }: { path: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function withdraw() {
    setPending(true);
    setError(null);
    const { error } = await request(path, "POST");
    setPending(false);
    if (error) setError(error.message);
    router.refresh();
  }

  if (!confirming) {
    return (
      <Button variant="ghost" onClick={() => setConfirming(true)}>
        {tracker.withdraw.start}
      </Button>
    );
  }

  return (
    <div className="rounded-2xl bg-blush px-5 py-4">
      <p className="mb-3 text-sm font-medium">{tracker.withdraw.warning}</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={withdraw} disabled={pending}>
          {tracker.withdraw.confirm}
        </Button>
        <Button variant="ghost" onClick={() => setConfirming(false)}>
          {tracker.withdraw.cancel}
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
