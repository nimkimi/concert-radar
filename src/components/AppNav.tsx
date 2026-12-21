"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkLoading } from "./LinkLoading";
import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { href: "/dashboard", label: "Shows", icon: "M3 5h18v14H3zM3 12h18" },
  { href: "/dashboard/artists", label: "Artists", icon: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21v-1a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1" },
  { href: "/dashboard/settings", label: "Settings", icon: "M3 7h10M19 7h2M3 17h2M11 17h10M16 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM8 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" },
];

/** Links across the top; on phones they move to a bar at the bottom. */
export function AppNav() {
  const path = usePathname();
  const isActive = (href: string) =>
    href === "/dashboard" ? path === href || path.startsWith("/dashboard/concerts") : path.startsWith(href);

  return (
    <header className="frame flex items-center gap-8 py-3">
      <Link href="/dashboard" className="text-lg font-black uppercase no-underline [font-stretch:125%]">Concert Radar</Link>
      <nav
        aria-label="Main"
        className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:grid max-md:grid-cols-3 max-md:border-t-2 max-md:border-tile-line max-md:bg-tile max-md:pb-[env(safe-area-inset-bottom)] md:flex md:gap-1"
      >
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={isActive(l.href) ? "page" : undefined}
            className="flex items-center justify-center gap-2 font-bold no-underline hover:bg-white/10 focus-visible:-outline-offset-4 aria-[current]:bg-tile-ink aria-[current]:text-tile max-md:min-h-16 max-md:flex-col max-md:gap-0.5 max-md:text-sm md:min-h-11 md:rounded-sm md:px-4"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="md:hidden" aria-hidden>
              <path d={l.icon} />
            </svg>
            {l.label}
            <LinkLoading />
          </Link>
        ))}
      </nav>
      <div className="ml-auto"><ThemeToggle /></div>
    </header>
  );
}
