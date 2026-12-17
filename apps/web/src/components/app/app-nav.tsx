"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { rememberWorkspace } from "@/lib/workspace";

const pages = [
  { label: "Today", href: "/today" },
  { label: "Jobs", href: "/jobs" },
  { label: "Candidates", href: "/candidates" },
  { label: "Insights", href: "/insights" },
  { label: "Team", href: "/team" },
  { label: "Settings", href: "/settings" },
];

export function AppNav({ hidden = [] }: { hidden?: string[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-wrap gap-1">
      {pages.filter((page) => !hidden.includes(page.href)).map((page) => (
        <Link
          key={page.href}
          href={page.href}
          aria-current={pathname === page.href || pathname.startsWith(`${page.href}/`) ? "page" : undefined}
          className={buttonClasses("ghost", "max-sm:px-2 aria-[current=page]:bg-lilac aria-[current=page]:text-ink")}
        >
          {page.label}
        </Link>
      ))}
    </nav>
  );
}

export function WorkspaceSwitcher({ current, options }: { current: string; options: { slug: string; name: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();

  if (options.length < 2) return <span className="truncate text-sm font-semibold">{options[0]?.name}</span>;

  return (
    <select
      aria-label="Company"
      value={current}
      onChange={(event) => {
        rememberWorkspace(event.target.value);
        // A single job belongs to the old company, so go back to the list.
        const detail = /^\/(jobs|candidates)\//.exec(pathname);
        if (detail) router.push(`/${detail[1]}`);
        if (pathname.startsWith("/interviews/")) router.push("/today");
        router.refresh();
      }}
      className="max-w-48 truncate rounded-full border border-lilac bg-petal px-3 py-2 text-sm font-semibold"
    >
      {options.map((option) => (
        <option key={option.slug} value={option.slug}>
          {option.name}
        </option>
      ))}
    </select>
  );
}
