"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="min-h-12 w-full rounded-xl border border-line bg-recessed font-display text-sm uppercase tracking-[0.14em] text-offwhite"
    >
      {pending ? "Signing out" : "Sign Out"}
    </button>
  );
}
