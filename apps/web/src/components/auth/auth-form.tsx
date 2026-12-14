"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { authContent } from "@/content/auth";
import { postJson, type ApiError } from "@/lib/api";
import { Field } from "./field";

export function AuthForm({ mode }: { mode: "signup" | "login" }) {
  const content = authContent[mode];
  const signup = mode === "signup";
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const values = Object.fromEntries(new FormData(event.currentTarget));
    const failure = await postJson(signup ? "/auth/register" : "/auth/login", values);

    if (failure) {
      setError(failure);
      setPending(false);
      return;
    }
    router.replace(authContent.home);
    router.refresh();
  }

  const fieldError = (name: string) => error?.fields[name]?.[0];

  return (
    <>
      <h1 className="font-display text-4xl font-semibold">{content.title}</h1>
      <p className="mt-2 text-muted">{content.subtitle}</p>

      {/* method="post" keeps the password out of the address bar if the script has not loaded yet. */}
      <form method="post" onSubmit={submit} noValidate className="mt-8 space-y-5">
        {error && (
          <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
            {error.message}
          </p>
        )}
        {signup && <Field label="Your name" name="name" autoComplete="name" required error={fieldError("name")} />}
        <Field label="Work email" name="email" type="email" autoComplete="email" required error={fieldError("email")} />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={signup ? "new-password" : "current-password"}
          required
          hint={signup ? "At least 10 characters. A short sentence works well." : undefined}
          error={fieldError("password")}
        />
        {!signup && (
          <p className="text-right text-sm">
            <Link href={authContent.forgotLink.href} className="font-semibold text-plum underline-offset-4 hover:underline">
              {authContent.forgotLink.label}
            </Link>
          </p>
        )}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? content.pending : content.action}
        </Button>
        {signup && (
          <p className="text-center text-xs text-muted">
            By creating an account you agree to our{" "}
            <Link href="/terms" target="_blank" className="font-semibold text-plum underline underline-offset-2">
              terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" className="font-semibold text-plum underline underline-offset-2">
              privacy policy
            </Link>
            .
          </p>
        )}
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {content.switchText}{" "}
        <Link href={content.switchLink.href} className="font-semibold text-plum underline underline-offset-4">
          {content.switchLink.label}
        </Link>
      </p>
    </>
  );
}
