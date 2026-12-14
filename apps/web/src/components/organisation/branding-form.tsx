"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { TextareaField } from "@/components/auth/textarea-field";
import { Button } from "@/components/ui/button";
import { colourChoices } from "@/content/branding";
import { postForm, request, type ApiError } from "@/lib/api";

type Props = { slug: string; brandColour: string | null; about: string | null; logo: string | null };

export function BrandingForm({ slug, brandColour, about, logo }: Props) {
  const router = useRouter();
  const [colour, setColour] = useState(brandColour ?? colourChoices[0]!.value);
  const [error, setError] = useState<ApiError | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function run(task: () => Promise<ApiError | null>) {
    setPending(true);
    setError(null);
    setSaved(false);
    const failure = await task();
    setPending(false);
    setError(failure);
    setSaved(!failure);
    if (!failure) router.refresh();
  }

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.set("logo", file);
    // Cleared so that choosing the same file again still uploads it.
    input.value = "";
    run(() => postForm(`/organisations/${slug}/logo`, form));
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const about = new FormData(event.currentTarget).get("about");
    run(async () => (await request(`/organisations/${slug}`, "PATCH", { brandColour: colour, about })).error);
  }

  const fieldError = (name: string) => error?.fields[name]?.[0];

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="logo" className="mb-1.5 block text-sm font-semibold">
          Logo
        </label>
        {logo && (
          <div className="mb-3 flex flex-wrap items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api${logo}`} alt="Current logo" className="h-12 w-auto max-w-56 object-contain" />
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() => run(async () => (await request(`/organisations/${slug}/logo`, "DELETE")).error)}
            >
              Remove
            </Button>
          </div>
        )}
        <input
          id="logo"
          type="file"
          accept=".png,.jpg,.jpeg,.webp"
          onChange={upload}
          disabled={pending}
          className="w-full rounded-2xl border border-dashed border-plum/40 bg-mist p-4 text-sm file:mr-4 file:rounded-full file:border-0 file:bg-lilac file:px-4 file:py-2 file:font-semibold file:text-ink"
        />
        <p className={`mt-1.5 text-sm ${fieldError("logo") ? "text-[#a33b62]" : "text-muted"}`}>
          {fieldError("logo") ?? "PNG, JPG or WebP, up to 1 MB. It is saved as soon as you choose it."}
        </p>
      </div>

      <form method="post" onSubmit={save} noValidate className="space-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Colour</legend>
          <div className="flex flex-wrap items-center gap-2">
            {colourChoices.map((choice) => (
              <button
                key={choice.value}
                type="button"
                aria-label={choice.name}
                aria-pressed={colour === choice.value}
                onClick={() => setColour(choice.value)}
                style={{ backgroundColor: choice.value }}
                className="size-9 rounded-full border-2 border-petal aria-pressed:ring-4 aria-pressed:ring-ink"
              />
            ))}
            <label className="flex items-center gap-2 text-sm">
              <input type="color" value={colour} onChange={(event) => setColour(event.target.value)} className="size-9" />
              Your own
            </label>
          </div>
          <p className="mt-3">
            <span style={{ backgroundColor: colour }} className="inline-block rounded-full px-6 py-2 text-sm font-semibold text-white">
              Apply for this role
            </span>
          </p>
          {fieldError("brandColour") && <p className="mt-1.5 text-sm text-[#a33b62]">{fieldError("brandColour")}</p>}
        </fieldset>
        <TextareaField
          label="About your company (optional)"
          name="about"
          rows={4}
          maxLength={1000}
          defaultValue={about ?? ""}
          hint="Shown at the top of your careers page."
          error={fieldError("about")}
        />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={pending}>
            Save
          </Button>
          <Link href={`/careers/${slug}`} target="_blank" className="text-sm font-semibold text-plum hover:underline">
            View careers page →
          </Link>
        </div>
      </form>

      {saved && (
        <p role="status" className="rounded-2xl bg-sage px-4 py-3 text-sm font-medium">
          Saved
        </p>
      )}
      {error && Object.keys(error.fields).length === 0 && (
        <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          {error.message}
        </p>
      )}
    </div>
  );
}
