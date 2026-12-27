"use client";

import { useId, useState } from "react";
import {
  passwordInputType,
  passwordToggleLabel,
} from "@/lib/password-visibility";

type PasswordInputProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  required?: boolean;
  minLength?: number;
  disabled?: boolean;
};

function EyeIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.4 12s3.4-6.5 9.6-6.5S21.6 12 21.6 12s-3.4 6.5-9.6 6.5S2.4 12 2.4 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="12"
        r="2.7"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 3.5 21 20.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M9.4 6.1A10.4 10.4 0 0 1 12 5.5c6.2 0 9.6 6.5 9.6 6.5a16 16 0 0 1-3.2 3.8M6.2 8.2A15.6 15.6 0 0 0 2.4 12S5.8 18.5 12 18.5c1.3 0 2.5-.3 3.6-.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.1 10.2A2.7 2.7 0 0 0 12 14.7c.6 0 1.2-.2 1.6-.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  required,
  minLength,
  disabled,
}: PasswordInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={inputId}
        type={passwordInputType(visible)}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-xl border border-line bg-recessed py-2 pl-3 pr-12 text-offwhite outline-none focus:border-olive"
        required={required}
        minLength={minLength}
        disabled={disabled}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={passwordToggleLabel(visible)}
        aria-pressed={visible}
        aria-controls={inputId}
        disabled={disabled}
        className="absolute inset-y-0 right-0 flex min-h-11 min-w-11 items-center justify-center rounded-r-xl text-muted hover:text-offwhite disabled:opacity-70"
      >
        {visible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}
