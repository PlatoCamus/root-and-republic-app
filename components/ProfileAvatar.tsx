"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getInitials } from "@/lib/initials";

type ProfileAvatarProps = {
  fullName: string;
};

export function ProfileAvatar({ fullName }: ProfileAvatarProps) {
  const pathname = usePathname();
  const active = pathname === "/profile";

  return (
    <Link
      href="/profile"
      aria-label="Open profile"
      aria-current={active ? "page" : undefined}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-olive font-display text-sm font-semibold uppercase tracking-[0.08em] text-offwhite ${
        active ? "ring-2 ring-brass ring-offset-2 ring-offset-header" : ""
      }`}
    >
      {getInitials(fullName)}
    </Link>
  );
}
