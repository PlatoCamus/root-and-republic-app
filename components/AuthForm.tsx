"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Mode = "signup" | "signin";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");

    const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/signin";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const payload = (await response.json()) as {
      redirect?: string;
      error?: string;
      errors?: Record<string, string>;
    };

    setPending(false);

    if (!response.ok) {
      setError(
        payload.error ||
          payload.errors?.email ||
          payload.errors?.password ||
          "Unable to continue.",
      );
      return;
    }

    router.push(payload.redirect || "/onboarding");
    router.refresh();
  }

  return (
    <div className="w-full rounded-3xl border border-line bg-slate p-5 shadow-[0_18px_40px_rgba(0,0,0,0.28)]">
      <div className="mb-5 grid grid-cols-[1.4fr_1fr] rounded-full bg-recessed p-1">
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError("");
          }}
          className={`min-h-11 whitespace-nowrap rounded-full px-2 font-display text-[10px] uppercase tracking-[0.04em] ${
            mode === "signup" ? "bg-olive text-offwhite" : "text-muted"
          }`}
        >
          Create Account
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError("");
          }}
          className={`min-h-11 whitespace-nowrap rounded-full px-2 font-display text-[10px] uppercase tracking-[0.04em] ${
            mode === "signin" ? "bg-olive text-offwhite" : "text-muted"
          }`}
        >
          Sign In
        </button>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.16em] text-muted">
            Email Address
          </span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
            required
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.16em] text-muted">
            Password
          </span>
          <input
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
            required
            minLength={mode === "signup" ? 8 : 1}
          />
        </label>
        {error ? <p className="text-sm text-brass">{error}</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 w-full rounded-xl bg-olive font-display text-base uppercase tracking-[0.14em] text-offwhite hover:bg-olive-hover disabled:opacity-70"
        >
          {pending
            ? "Please wait"
            : mode === "signup"
              ? "Create Account"
              : "Sign In"}
        </button>
      </form>
    </div>
  );
}
