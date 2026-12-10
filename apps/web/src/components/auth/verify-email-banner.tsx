"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/api";

export function VerifyEmailBanner({ email }: { email: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function resend() {
    setStatus("sending");
    setError(null);
    const failure = await postJson("/auth/verify-email/resend");
    setError(failure?.message ?? null);
    setStatus(failure ? "idle" : "sent");
  }

  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-card bg-honey px-6 py-4">
      <p role="status" className="text-sm font-medium">
        {error ?? (status === "sent" ? `A new link is on its way to ${email}.` : `Please confirm ${email} using the link we sent you.`)}
      </p>
      {status !== "sent" && (
        <Button variant="ghost" onClick={resend} disabled={status === "sending"} className="bg-petal">
          Send it again
        </Button>
      )}
    </div>
  );
}
