"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TextareaField } from "@/components/auth/textarea-field";
import { Button } from "@/components/ui/button";
import { request, type ApiError } from "@/lib/api";
import { formatMoment } from "@/lib/job-format";
import type { Note } from "@/lib/session";

type Props = { path: string; notes: Note[]; userId: string; canManage: boolean };

export function Notes({ path, notes, userId, canManage }: Props) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function send(url: string, method: "POST" | "DELETE", body?: unknown) {
    setPending(true);
    setError(null);
    const { error } = await request(url, method, body);
    setPending(false);
    setError(error);
    if (!error) router.refresh();
    return !error;
  }

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await send(path, "POST", { body: new FormData(form).get("body") })) form.reset();
  }

  return (
    <div className="space-y-4">
      {notes.length === 0 && <p className="text-sm text-muted">No notes yet.</p>}
      <ul className="space-y-3">
        {notes.map((note) => (
          <li key={note.id} className="rounded-2xl bg-mist px-4 py-3">
            <p className="whitespace-pre-line text-sm">{note.body}</p>
            <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted">
              <span>
                {note.author ?? "Former member"} · {formatMoment(note.createdAt)}
              </span>
              {(canManage || note.authorId === userId) && (
                <button
                  type="button"
                  onClick={() => send(`${path}/${note.id}`, "DELETE")}
                  disabled={pending}
                  className="rounded-full px-3 py-1 font-semibold text-plum hover:bg-lilac"
                >
                  Delete
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <form method="post" onSubmit={add} noValidate className="space-y-3">
        <TextareaField
          label="Add a note"
          name="body"
          rows={3}
          hint="Only your team can see this. Candidates may ask for a copy of what is written about them."
          error={error?.fields.body?.[0]}
        />
        {error && !error.fields.body && (
          <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
            {error.message}
          </p>
        )}
        <Button type="submit" variant="secondary" disabled={pending}>
          Save note
        </Button>
      </form>
    </div>
  );
}
