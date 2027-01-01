"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";
import { Logo } from "./logo";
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

  // The login page has its own logo and no menu.
  if (pathname === "/login") return null;

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 whitespace-nowrap lg:gap-8">
        <Link href="/" className={`flex items-center gap-2.5 text-xl font-bold ${focusStyle}`}>
          <Logo />
          Job Finder
        </Link>
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-6 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:static md:flex md:border-0 lg:gap-1 md:pb-0"
        >
          {pages.map(({ href, name, icon }) => {
            const isHere =
              pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
            return (
              <Link
                key={href}
                href={href}
                aria-current={isHere ? "page" : undefined}
                className={`${notOnPhone.includes(href) ? "hidden md:flex" : "flex"} min-h-14 flex-col items-center justify-center gap-1 text-center text-xs leading-none md:min-h-10 md:rounded-lg md:border md:px-2 lg:px-3 md:text-base focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${
                  isHere
                    ? "border-ink font-semibold text-brand md:bg-ink md:text-white"
                    : "border-transparent text-ink hover:bg-soft active:bg-line md:hover:border-ink"
                }`}
              >
                <Icon name={icon} className="size-5 md:hidden" />
                {name}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
