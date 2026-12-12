"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Field } from "@/components/auth/field";
import { Notice } from "@/components/auth/notice";
import { useLinkToken } from "@/components/auth/use-link-token";
import { Button } from "@/components/ui/button";
import { authContent } from "@/content/auth";
import { roles, type Role } from "@/content/team";
import { request, type ApiError } from "@/lib/api";
import { rememberWorkspace } from "@/lib/workspace";

type Preview = { email: string; role: Role; company: string; hasAccount: boolean };

type State = { invitation: Preview; signedInAs: string | null } | { problem: string } | null;

export function AcceptInvitation() {
  const token = useLinkToken();
  const router = useRouter();
  const [state, setState] = useState<State>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  const load = useCallback(async (token: string): Promise<State> => {
    const [preview, me] = await Promise.all([
      request<{ invitation: Preview }>("/invitations/preview", "POST", { token }),
      request<{ user: { email: string } }>("/auth/me"),
    ]);
    if (preview.error) return { problem: preview.error.message };
    return { invitation: preview.data.invitation, signedInAs: me.data?.user.email ?? null };
  }, []);

  useEffect(() => {
    if (!token) return;
    let stale = false;
    load(token).then((next) => !stale && setState(next));
    return () => {
      stale = true;
    };
  }, [token, load]);

  if (token === "") {
    return <Notice title="This link is incomplete" text="Open the link from your email again." action={authContent.backToSignIn} />;
  }
  if (!state) return <p className="text-center text-muted">Opening your invitation…</p>;
  if ("problem" in state) {
    return <Notice title="We could not open this invitation" text={state.problem} action={authContent.backToSignIn} />;
  }

  const { invitation, signedInAs } = state;
  const wrongAccount = signedInAs !== null && signedInAs !== invitation.email;

  async function accept() {
    const { data, error } = await request<{ organisation: { slug: string } }>("/invitations/accept", "POST", { token });
    if (error) return error;
    rememberWorkspace(data.organisation.slug);
    router.replace(authContent.home);
    router.refresh();
    return null;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    if (!signedInAs) {
      const values = { ...Object.fromEntries(new FormData(event.currentTarget)), email: invitation.email };
      const path = invitation.hasAccount ? "/auth/login" : "/auth/register";
      const { error } = await request(path, "POST", values);
      if (error) {
        setError(error);
        setPending(false);
        return;
      }
      setState({ invitation, signedInAs: invitation.email });
    }

    const failure = await accept();
    if (failure) {
      setError(failure);
      setPending(false);
    }
  }

  async function signOut() {
    const { error } = await request("/auth/logout", "POST");
    if (error) return setError(error);
    setState({ invitation, signedInAs: null });
  }

  return (
    <>
      <h1 className="text-balance font-display text-4xl font-semibold">Join {invitation.company}</h1>
      <p className="mt-2 text-muted">
        You are invited as <strong className="text-ink">{roles[invitation.role].label}</strong> using {invitation.email}.
      </p>

      <form method="post" onSubmit={submit} noValidate className="mt-8 space-y-5">
        {error && (
          <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
            {error.message}
          </p>
        )}
        {wrongAccount ? (
          <>
            <p className="rounded-2xl bg-honey px-4 py-3 text-sm font-medium">
              You are signed in as {signedInAs}. Sign out to accept with the invited address.
            </p>
            <Button variant="secondary" className="w-full" onClick={signOut}>
              Sign out
            </Button>
          </>
        ) : (
          <>
            {!signedInAs && !invitation.hasAccount && (
              <Field label="Your name" name="name" autoComplete="name" required error={error?.fields.name?.[0]} />
            )}
            {!signedInAs && (
              <Field
                label={invitation.hasAccount ? "Your password" : "Choose a password"}
                name="password"
                type="password"
                autoComplete={invitation.hasAccount ? "current-password" : "new-password"}
                required
                hint={invitation.hasAccount ? undefined : "At least 10 characters. A short sentence works well."}
                error={error?.fields.password?.[0]}
              />
            )}
            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Joining…" : `Join ${invitation.company}`}
            </Button>
          </>
        )}
      </form>
    </>
  );
}
