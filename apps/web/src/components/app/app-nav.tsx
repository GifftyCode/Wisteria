"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { rememberWorkspace } from "@/lib/workspace";

const pages = [
  { label: "Today", href: "/today" },
  { label: "Jobs", href: "/jobs" },
  { label: "Team", href: "/team" },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex gap-1">
      {pages.map((page) => (
        <Link
          key={page.href}
          href={page.href}
          aria-current={pathname === page.href || pathname.startsWith(`${page.href}/`) ? "page" : undefined}
          className={buttonClasses("ghost", "max-sm:px-3 aria-[current=page]:bg-lilac aria-[current=page]:text-ink")}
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
        if (pathname.startsWith("/jobs/")) router.push("/jobs");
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
