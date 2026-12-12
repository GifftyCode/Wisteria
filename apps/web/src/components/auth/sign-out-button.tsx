"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/api";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    if (await postJson("/auth/logout")) {
      setFailed(true);
      setPending(false);
      return;
    }
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3">
      {failed && (
        <span role="alert" className="text-sm text-muted">
          Could not sign out. Try again.
        </span>
      )}
      <Button variant="secondary" className="whitespace-nowrap max-sm:px-4" onClick={signOut} disabled={pending}>
        Sign out
      </Button>
    </div>
  );
}
