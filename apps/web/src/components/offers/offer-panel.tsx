"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/auth/field";
import { SelectField } from "@/components/auth/select-field";
import { TextareaField } from "@/components/auth/textarea-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { salaryPeriods, toOptions } from "@/content/jobs";
import { offerStatuses } from "@/content/offers";
import { onboarding } from "@/content/onboarding";
import { request, type ApiError } from "@/lib/api";
import { formatDate, formatSalary } from "@/lib/job-format";
import type { Offer } from "@/lib/session";

type Props = {
  path: string;
  offer: Offer | null;
  /** How many others for this role are still owed an answer, once it is full. */
  stillWaiting: number;
  jobId: string;
  name: string;
  canApprove: boolean;
  /** False once the application is closed, when no new offer can be made. */
  open: boolean;
  defaults: { currency: string; salaryPeriod: "month" | "year"; expiresOn: string };
};

export function OfferPanel({ path, offer, stillWaiting, jobId, name, canApprove, open, defaults }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState<"send" | "withdraw" | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function call(url: string, method: "POST" | "PUT", body?: unknown) {
    setPending(true);
    setError(null);
    const { error } = await request(url, method, body);
    setPending(false);
    setError(error);
    setConfirming(null);
    if (!error) setEditing(false);
    router.refresh();
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    return call(path, "PUT", Object.fromEntries(new FormData(event.currentTarget)));
  }

  const alert = error && Object.keys(error.fields).length === 0 && (
    <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
      {error.message}
    </p>
  );
  const unsent = offer && ["draft", "pending_approval", "approved"].includes(offer.status);
  const over = !offer || offer.status === "declined" || offer.status === "withdrawn";

  if (editing) {
    const values = unsent ? offer : null;
    const currency = values?.currency ?? defaults.currency;
    const currencies = [...onboarding.currencies];
    if (!currencies.some((option) => option.value === currency)) currencies.push({ value: currency, label: currency });

    return (
      <form method="post" onSubmit={save} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            label="Salary"
            name="salary"
            inputMode="numeric"
            defaultValue={values?.salary.toLocaleString("en") ?? ""}
            error={error?.fields.salary?.[0]}
          />
          <SelectField label="Currency" name="currency" defaultValue={currency} options={currencies} />
          <SelectField
            label="Paid"
            name="salaryPeriod"
            defaultValue={values?.salaryPeriod ?? defaults.salaryPeriod}
            options={toOptions(salaryPeriods)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start date (optional)" name="startDate" type="date" defaultValue={values?.startDate ?? ""} />
          <Field
            label="Last day to accept"
            name="expiresOn"
            type="date"
            defaultValue={values?.expiresOn ?? defaults.expiresOn}
            error={error?.fields.expiresOn?.[0]}
          />
        </div>
        <TextareaField
          label="Anything else (optional)"
          name="terms"
          rows={4}
          maxLength={2000}
          hint="Benefits, probation and other terms. The candidate reads this."
          defaultValue={values?.terms ?? ""}
          error={error?.fields.terms?.[0]}
        />
        {alert}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            Save offer
          </Button>
          <Button variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      {!offer && <p className="text-sm text-muted">No offer yet.</p>}
      {offer && (
        <div className="rounded-2xl bg-mist px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">
              {formatSalary({ ...offer, salaryMin: offer.salary, salaryMax: offer.salary })}
            </p>
            <Badge tone={offerStatuses[offer.status].tone}>{offerStatuses[offer.status].label}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            {offer.startDate ? `Starts ${formatDate(offer.startDate)}. ` : ""}
            Open until {formatDate(offer.expiresOn)}.
          </p>
          {offer.terms && <p className="mt-2 whitespace-pre-line text-sm">{offer.terms}</p>}
          {offer.signedName && <p className="mt-2 text-sm">Accepted by typing “{offer.signedName}”.</p>}
          {offer.declineReason && <p className="mt-2 text-sm">Their reason: {offer.declineReason}</p>}
        </div>
      )}
      {stillWaiting > 0 && (
        <p className="rounded-2xl bg-honey px-4 py-3 text-sm font-medium">
          This role is filled. {stillWaiting} other {stillWaiting === 1 ? "applicant has" : "applicants have"} not had an
          answer yet.{" "}
          <Link href={`/jobs/${jobId}`} className="font-semibold underline">
            Let them know
          </Link>
        </p>
      )}
      {alert}

      {confirming ? (
        <div className="rounded-2xl bg-blush px-4 py-3">
          <p className="mb-2 text-sm font-medium">
            {confirming === "send"
              ? `${name} will be emailed a link to read and answer this offer.`
              : offer?.status === "sent"
                ? `${name} has this offer. Withdrawing it shows them it was withdrawn. Write to them to explain.`
                : "This draft will be discarded."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => call(`${path}/${confirming}`, "POST")} disabled={pending}>
              {confirming === "send" ? "Send the offer" : "Yes, withdraw"}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(null)}>
              Not yet
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {over && open && <Button onClick={() => setEditing(true)}>Prepare an offer</Button>}
          {canApprove && (offer?.status === "draft" || offer?.status === "pending_approval") && (
            <Button onClick={() => call(`${path}/approve`, "POST", { offerId: offer.id })} disabled={pending}>
              Approve
            </Button>
          )}
          {!canApprove && offer?.status === "draft" && (
            <Button onClick={() => call(`${path}/submit`, "POST")} disabled={pending}>
              Ask for approval
            </Button>
          )}
          {offer?.status === "approved" && <Button onClick={() => setConfirming("send")}>Send to candidate</Button>}
          {unsent && (
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
          {(unsent || offer?.status === "sent") && (
            <Button variant="ghost" onClick={() => setConfirming("withdraw")}>
              {unsent ? "Discard" : "Withdraw offer"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
