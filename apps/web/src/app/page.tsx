import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { brand } from "@/lib/brand";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-6 px-6 text-center">
      <Badge>Coming soon</Badge>
      <h1 className="font-display text-5xl font-semibold leading-tight sm:text-6xl">{brand.name}</h1>
      <p className="text-lg text-muted">{brand.tagline}</p>
      <Link href="/styleguide" className="font-semibold text-plum underline underline-offset-4">
        View the style guide
      </Link>
    </main>
  );
}
