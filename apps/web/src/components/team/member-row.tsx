"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { roles, type Role } from "@/content/team";
import { request } from "@/lib/api";
import type { Member } from "@/lib/session";

type Props = { slug: string; member: Member; isYou: boolean; canManage: boolean; canManageOwners: boolean };

export function MemberRow({ slug, member, isYou, canManage, canManageOwners }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  const editable = canManage && (member.role !== "owner" || canManageOwners);
  const removable = isYou || editable;
  const choices = (Object.keys(roles) as Role[]).filter((role) => role !== "owner" || canManageOwners);

  async function send(method: "PATCH" | "DELETE", body?: unknown) {
    setPending(true);
    setError(null);
    const { error } = await request(`/organisations/${slug}/members/${member.userId}`, method, body);
    setPending(false);
    setConfirming(false);
    if (error) return setError(error.message);
    if (method === "DELETE" && isYou) router.replace("/today");
    router.refresh();
  }

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">
            {member.name} {isYou && <span className="font-normal text-muted">(you)</span>}
          </p>
          <p className="truncate text-sm text-muted">{member.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {editable ? (
            <select
              aria-label={`Role of ${member.name}`}
              value={member.role}
              disabled={pending}
              onChange={(event) => send("PATCH", { role: event.target.value })}
              className="rounded-full border border-lilac bg-petal px-3 py-2 text-sm font-semibold"
            >
              {choices.map((role) => (
                <option key={role} value={role}>
                  {roles[role].label}
                </option>
              ))}
            </select>
          ) : (
            <Badge>{roles[member.role].label}</Badge>
          )}
          {removable &&
            (confirming ? (
              <>
                <Button className="px-4 py-2" onClick={() => send("DELETE")} disabled={pending}>
                  {isYou ? "Yes, leave" : "Yes, remove"}
                </Button>
                <Button variant="ghost" className="px-4 py-2" onClick={() => setConfirming(false)}>
                  Keep
                </Button>
              </>
            ) : (
              <Button variant="ghost" className="px-4 py-2" onClick={() => setConfirming(true)}>
                {isYou ? "Leave" : "Remove"}
              </Button>
            ))}
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-2 rounded-2xl bg-blush px-4 py-2 text-sm font-medium">
          {error}
        </p>
      )}
    </li>
  );
}
