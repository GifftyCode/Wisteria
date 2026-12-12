"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/auth/field";
import { SelectField } from "@/components/auth/select-field";
import { Button } from "@/components/ui/button";
import { invitableRoles, roles, type Role } from "@/content/team";
import { postJson, type ApiError } from "@/lib/api";

export function InviteForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [role, setRole] = useState<Role>("recruiter");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email"));
    setPending(true);
    setError(null);
    setSentTo(null);

    const failure = await postJson(`/organisations/${slug}/invitations`, { email, role });
    setPending(false);
    if (failure) return setError(failure);
    setSentTo(email);
    form.reset();
    router.refresh();
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-4">
      {error && (
        <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          {error.message}
        </p>
      )}
      {sentTo && (
        <p role="status" className="rounded-2xl bg-sage px-4 py-3 text-sm font-medium">
          Invitation sent to {sentTo}.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" name="email" type="email" required error={error?.fields.email?.[0]} />
        <SelectField
          label="Role"
          name="role"
          value={role}
          onChange={(event) => setRole(event.target.value as Role)}
          options={invitableRoles.map((value) => ({ value, label: roles[value].label }))}
          error={error?.fields.role?.[0]}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{roles[role].description}</p>
        <Button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send invitation"}
        </Button>
      </div>
    </form>
  );
}
