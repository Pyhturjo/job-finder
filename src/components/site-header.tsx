"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  { href: "/jobs", name: "Jobs" },
  { href: "/add", name: "Add a job" },
  { href: "/companies", name: "Companies" },
  { href: "/cities", name: "Cities" },
  { href: "/settings", name: "Settings" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-5xl flex-wrap items-baseline gap-x-5 gap-y-1 px-4 py-3"
      >
        <Link href="/" className="mr-3 text-lg font-bold">
          Job Finder
        </Link>
        {pages.map(({ href, name }) => {
          const isHere = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isHere ? "page" : undefined}
              className={
                isHere
                  ? "border-b-2 border-teal-700 py-1 font-medium"
                  : "border-b-2 border-transparent py-1 text-slate-700 hover:border-slate-300"
              }
            >
              {name}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
