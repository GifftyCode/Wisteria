"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/auth/field";
import { SelectField } from "@/components/auth/select-field";
import { Button } from "@/components/ui/button";
import { durations, modes } from "@/content/interviews";
import { request, type ApiError } from "@/lib/api";

type Props = { path: string; members: { userId: string; name: string }[]; timeZone: string };

export function ScheduleForm({ path, members, timeZone }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await request(path, "POST", {
      startsAt: form.get("startsAt"),
      durationMinutes: Number(form.get("durationMinutes")),
      mode: form.get("mode"),
      location: form.get("location"),
      interviewerIds: form.getAll("interviewer"),
    });
    setPending(false);
    setError(error);
    if (error) return;
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Arrange an interview
      </Button>
    );
  }

  return (
    <form method="post" onSubmit={save} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Date and time"
          name="startsAt"
          type="datetime-local"
          hint={`On the clock in ${timeZone.replaceAll("_", " ")}`}
          error={error?.fields.startsAt?.[0]}
        />
        <SelectField
          label="Length"
          name="durationMinutes"
          defaultValue="45"
          options={durations.map((minutes) => ({ value: String(minutes), label: `${minutes} minutes` }))}
        />
        <SelectField
          label="How"
          name="mode"
          options={Object.entries(modes).map(([value, label]) => ({ value, label }))}
        />
        <Field label="Link or address" name="location" maxLength={300} error={error?.fields.location?.[0]} />
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Who is interviewing?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {members.map((member) => (
            <label key={member.userId} className="flex items-center gap-3 rounded-2xl bg-mist px-4 py-3 text-sm font-medium">
              <input type="checkbox" name="interviewer" value={member.userId} className="size-4 accent-plum" />
              {member.name}
            </label>
          ))}
        </div>
        {error?.fields.interviewerIds && (
          <p className="mt-1.5 text-sm text-[#a33b62]">{error.fields.interviewerIds[0]}</p>
        )}
      </fieldset>
      <p className="text-sm text-muted">
        This moves them to Interview and emails the panel. The candidate is not emailed: use “Write to them”, where the
        time and place are filled in.
      </p>
      {error && Object.keys(error.fields).length === 0 && (
        <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          {error.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          Arrange
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          Not now
        </Button>
      </div>
    </form>
  );
}
