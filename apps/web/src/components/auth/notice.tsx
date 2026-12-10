import Link from "next/link";
import { Blossom } from "@/components/marketing/blossom";
import { buttonClasses } from "@/components/ui/button";

/** A calm full-screen message with one way forward. */
export function Notice({ title, text, action }: { title: string; text: string; action: { label: string; href: string } }) {
  return (
    <div role="status" className="text-center">
      <Blossom className="mx-auto size-14" />
      <h1 className="mt-5 text-balance font-display text-3xl font-semibold">{title}</h1>
      <p className="mt-3 text-pretty text-muted">{text}</p>
      <Link href={action.href} className={buttonClasses("primary", "mt-8")}>
        {action.label}
      </Link>
    </div>
  );
}
