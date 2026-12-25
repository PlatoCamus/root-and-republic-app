"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/home", label: "Home" },
  { href: "/planner", label: "Planner" },
  { href: "/guides", label: "Guides" },
  { href: "/profile", label: "Profile" },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-header/95 backdrop-blur">
      <div className="mx-auto grid max-w-md grid-cols-4 px-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2">
        {ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-11 items-center justify-center rounded-full font-display text-sm uppercase tracking-[0.12em] ${
                active ? "text-brass" : "text-muted"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
