import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/marketing/logo";
import { Wisteria } from "@/components/marketing/wisteria";
import { authContent } from "@/content/auth";
import { getCurrentUser } from "@/lib/session";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  // If the API is down the form should still appear and explain the problem itself.
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect(authContent.home);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8">
        <Link href="/" className="self-start rounded-full">
          <Logo />
        </Link>
        <div className="m-auto w-full max-w-sm py-12">{children}</div>
      </main>

      <aside className="relative isolate m-4 hidden flex-col justify-end overflow-hidden rounded-[2.5rem] bg-iris p-14 text-white lg:flex">
        <Wisteria className="absolute left-0 top-0 -z-10 w-72 opacity-60" />
        <Wisteria className="absolute right-0 top-0 -z-10 w-72 -scale-x-100 opacity-60" />
        <p className="max-w-md text-balance font-display text-4xl font-semibold leading-tight">{authContent.aside.quote}</p>
        <ul className="mt-6 space-y-2 text-lilac">
          {authContent.aside.points.map((point) => (
            <li key={point}>✓ {point}</li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
