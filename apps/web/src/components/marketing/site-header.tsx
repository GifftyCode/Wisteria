import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { headerAction, navLinks, sections, signInLink } from "@/content/site";
import { Logo } from "./logo";

// "max-*:hidden" reliably beats the button's own display class. Written in full so Tailwind finds them.
const visibility = { sm: "max-sm:hidden", lg: "max-lg:hidden" };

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
        <Link href={signInLink.href} className={buttonClasses("ghost")}>
          {signInLink.label}
        </Link>
        <a href={headerAction.href} className={buttonClasses("secondary", "bg-petal/70 backdrop-blur max-sm:hidden")}>
          {headerAction.label}
        </a>
      </nav>
    </header>
  );
}
