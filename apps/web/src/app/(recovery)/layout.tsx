import { AuthShell } from "@/components/auth/auth-shell";

// Unlike sign-in, these screens must work whether or not someone is already signed in.
export default function RecoveryLayout({ children }: { children: React.ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
