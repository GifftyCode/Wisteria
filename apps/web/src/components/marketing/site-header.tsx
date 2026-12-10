import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { headerAction, navLinks, sections } from "@/content/site";
import { Logo } from "./logo";

// Written out in full so Tailwind can find the class names.
const visibility = { sm: "hidden sm:inline-block", md: "hidden md:inline-block" };

export function SiteHeader() {
  return (
    <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
      <Link href="/" className="rounded-full">
        <Logo />
      </Link>
      <nav aria-label="Main" className="flex items-center gap-2">
        {sections.map((id) => (
          <a key={id} href={`#${id}`} className={buttonClasses("ghost", visibility[navLinks[id].showFrom])}>
            {navLinks[id].label}
          </a>
        ))}
        <a href={headerAction.href} className={buttonClasses("secondary", "bg-petal/70 backdrop-blur")}>
          {headerAction.label}
        </a>
      </nav>
    </header>
  );
}
