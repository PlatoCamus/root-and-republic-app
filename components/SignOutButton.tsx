"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type SignOutButtonProps = {
  variant?: "button" | "subtle";
  label?: string;
};

export function SignOutButton({
  variant = "button",
  label = "Sign Out",
}: SignOutButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (variant === "subtle") {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="mt-4 w-full text-center text-sm text-muted underline-offset-4 hover:text-offwhite hover:underline disabled:opacity-70"
      >
        {pending ? "Signing out" : label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="min-h-12 w-full rounded-xl border border-line bg-recessed font-display text-sm uppercase tracking-[0.14em] text-offwhite"
    >
      {pending ? "Signing out" : label}
    </button>
  );
}
