"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/auth/field";
import { SelectField } from "@/components/auth/select-field";
import { TextareaField } from "@/components/auth/textarea-field";
import { Button } from "@/components/ui/button";
import { fillTemplate, messageTemplates, type TemplateId } from "@/content/care";
import { request, type ApiError } from "@/lib/api";

type Props = {
  /** The application's API address. */
  path: string;
  to: string;
  lastContactedAt: string | null;
  suggested: TemplateId;
  values: { name: string; job: string; company: string };
  emailVerified: boolean;
};

type Draft = { template: TemplateId; subject: string; body: string };

const draftFrom = (template: TemplateId, values: Props["values"]): Draft => ({
  template,
  subject: fillTemplate(messageTemplates[template].subject, values),
  body: fillTemplate(messageTemplates[template].body, values),
});

const options = Object.entries(messageTemplates).map(([value, { label }]) => ({ value, label }));

/** Nothing is sent until the message has been read back and confirmed. */
export function Reply({ path, to, lastContactedAt, suggested, values, emailVerified }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function post(action: "messages" | "replied", body: object) {
    setPending(true);
    setError(null);
    const { error } = await request(`${path}/${action}`, "POST", { lastContactedAt, ...body });
    setPending(false);
    setError(error);
    if (error) {
      setReviewing(false);
      return;
    }
    setDraft(null);
    router.refresh();
  }

  function review(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    const problem: ApiError["fields"] | null = !draft.subject.trim()
      ? { subject: ["Write a subject"] }
      : !draft.body.trim()
        ? { body: ["Write a message"] }
        : /\[[^\]]*\]/.test(draft.subject + draft.body)
          ? { body: ["Replace the parts in [square brackets] first"] }
          : null;
    setError(problem && { message: "Please check the highlighted fields", fields: problem });
    setReviewing(!problem);
  }

  const alert = error && Object.keys(error.fields).length === 0 && (
    <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
      {error.message}
    </p>
  );

  if (!draft) {
    return (
      <div className="space-y-3">
        {alert}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setDraft(draftFrom(suggested, values))} disabled={!emailVerified}>
            Write to them
          </Button>
          <Button variant="secondary" onClick={() => post("replied", {})} disabled={pending}>
            I replied another way
          </Button>
        </div>
        {!emailVerified && <p className="text-sm text-muted">Confirm your own email before writing to candidates.</p>}
      </div>
    );
  }

  const { closes } = messageTemplates[draft.template];

  if (reviewing) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">
          To <strong className="text-ink">{to}</strong>. Their answer will come to your email address.
          {values.name === "{name}" && " Their first name replaces {name} when it is sent."}
        </p>
        <div className="rounded-2xl bg-mist px-4 py-3">
          <p className="font-semibold">{draft.subject}</p>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{draft.body}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => post("messages", { subject: draft.subject, body: draft.body, closes })} disabled={pending}>
            {pending ? "Sending…" : "Send email"}
          </Button>
          <Button variant="ghost" onClick={() => setReviewing(false)} disabled={pending}>
            Keep editing
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={review} noValidate className="space-y-4">
      <SelectField
        label="Start from"
        name="template"
        options={options}
        value={draft.template}
        // Choosing a template replaces what is written below.
        onChange={(event) => {
          setError(null);
          setDraft(draftFrom(event.target.value as TemplateId, values));
        }}
      />
      <Field
        label="Subject"
        name="subject"
        maxLength={150}
        value={draft.subject}
        onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
        error={error?.fields.subject?.[0]}
      />
      <TextareaField
        label="Message"
        name="messageBody"
        rows={10}
        maxLength={5000}
        value={draft.body}
        onChange={(event) => setDraft({ ...draft, body: event.target.value })}
        error={error?.fields.body?.[0]}
      />
      {alert}
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Review before sending</Button>
        <Button
          variant="ghost"
          onClick={() => {
            setDraft(null);
            setError(null);
          }}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
