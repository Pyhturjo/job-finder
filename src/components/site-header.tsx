"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";
import { focusStyle } from "./styles";

const pages = [
  { href: "/", name: "Home", icon: "home" },
  { href: "/jobs", name: "Jobs", icon: "jobs" },
  { href: "/board", name: "Board", icon: "board" },
  { href: "/add", name: "Add a job", icon: "add" },
  { href: "/cv", name: "My CV", icon: "cv" },
  { href: "/companies", name: "Companies", icon: "company" },
  { href: "/cities", name: "Cities", icon: "city" },
  { href: "/settings", name: "Settings", icon: "settings" },
] as const;

// On a computer the menu is at the top. On a phone it is a bar at the bottom,
// where your thumb can reach it. It has room for six pages: the logo leads home
// there, and the home page leads to the cities.
const notOnPhone = ["/", "/cities"];
export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-8 px-4">
        <Link href="/" className={`flex items-center gap-2 text-lg font-semibold ${focusStyle}`}>
          <span className="grid size-8 place-items-center rounded-lg bg-accent text-ink">
            <Icon name="search" />
          </span>
          Job Finder
        </Link>
        {pathname !== "/login" && <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-6 bg-ink pb-[env(safe-area-inset-bottom)] md:static md:flex md:gap-1 md:pb-0"
        >
          {pages.map(({ href, name, icon }) => {
            const isHere =
              pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
            return (
              <Link
                key={href}
                href={href}
                aria-current={isHere ? "page" : undefined}
                className={`${notOnPhone.includes(href) ? "hidden md:flex" : "flex"} min-h-14 flex-col items-center justify-center gap-1 text-center text-[0.6875rem] leading-none md:min-h-10 md:flex-row md:gap-2 md:rounded-lg md:px-3 md:text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                  isHere ? "text-accent md:bg-white/10" : "text-slate-300 hover:text-white"
                }`}
              >
                <Icon name={icon} className="size-5 md:size-4" />
                {name}
              </Link>
            );
          })}
        </nav>}
      </div>
    </header>
  );
}
