"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { roles } from "@/content/team";
import { request } from "@/lib/api";
import type { Invitation } from "@/lib/session";

export function InvitationRow({ slug, invitation }: { slug: string; invitation: Invitation }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function cancel() {
    setPending(true);
    setError(null);
    const { error } = await request(`/organisations/${slug}/invitations/${invitation.id}`, "DELETE");
    setPending(false);
    if (error) return setError(error.message);
    router.refresh();
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <p className="min-w-0 truncate font-medium">{invitation.email}</p>
      <div className="flex items-center gap-2">
        <Badge tone="honey">Invited as {roles[invitation.role].label}</Badge>
        <Button variant="ghost" className="px-4 py-2" onClick={cancel} disabled={pending}>
          Cancel
        </Button>
      </div>
      {error && (
        <p role="alert" className="w-full rounded-2xl bg-blush px-4 py-2 text-sm font-medium">
          {error}
        </p>
      )}
    </li>
  );
}
