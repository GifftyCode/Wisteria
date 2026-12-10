import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Logo } from "./logo";

export function SiteHeader() {
  return (
    <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
      <Link href="/" className="rounded-full">
        <Logo />
      </Link>
      <a href="#evidence-lens" className={buttonClasses("secondary", "bg-petal/70 backdrop-blur")}>
        See it work
      </a>
    </header>
  );
}
