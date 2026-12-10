import { legalLinks, navLinks, sections } from "@/content/site";
import { brand } from "@/lib/brand";
import { Logo } from "./logo";

const linkClasses = "text-sm font-medium text-muted transition-colors duration-200 hover:text-plum";

export function SiteFooter() {
  return (
    <footer className="border-t border-lilac">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12 md:flex-row md:items-start md:justify-between">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-3 text-sm text-muted">{brand.tagline}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3">
          {sections.map((id) => (
            <a key={id} href={`#${id}`} className={linkClasses}>
              {navLinks[id].label}
            </a>
          ))}
          {legalLinks.map((link) => (
            <a key={link.href} href={link.href} className={linkClasses}>
              {link.label}
            </a>
          ))}
        </nav>
      </div>
      <p className="px-6 pb-8 text-center text-xs text-muted">
        © {new Date().getFullYear()} {brand.name}. All rights reserved.
      </p>
    </footer>
  );
}
