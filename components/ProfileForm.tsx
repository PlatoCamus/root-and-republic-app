"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export type ProfileFormValues = {
  fullName: string;
  phoneNumber: string;
  streetAddress: string;
  city: string;
  state: string;
  zipCode: string;
  emailMarketingOptIn: boolean;
  smsMarketingOptIn: boolean;
};

type ProfileFormProps = {
  email: string;
  initialValues?: Partial<ProfileFormValues>;
  submitLabel: string;
  successMessage?: string;
  redirectOnSave?: boolean;
};

const EMPTY: ProfileFormValues = {
  fullName: "",
  phoneNumber: "",
  streetAddress: "",
  city: "",
  state: "",
  zipCode: "",
  emailMarketingOptIn: false,
  smsMarketingOptIn: false,
};

export function ProfileForm({
  email,
  initialValues,
  submitLabel,
  successMessage,
  redirectOnSave = true,
}: ProfileFormProps) {
  const router = useRouter();
  const starting = useMemo(
    () => ({ ...EMPTY, ...initialValues }),
    [initialValues],
  );
  const [values, setValues] = useState<ProfileFormValues>(starting);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrors({});
    setFormError("");
    setSaved("");

    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const payload = (await response.json()) as {
      redirect?: string;
      error?: string;
      errors?: Record<string, string>;
    };
    setPending(false);

    if (!response.ok) {
      setErrors(payload.errors || {});
      setFormError(payload.error || "Please fix the highlighted fields.");
      return;
    }

    if (redirectOnSave) {
      router.push(payload.redirect || "/home");
      router.refresh();
      return;
    }

    setSaved(successMessage || "Profile saved.");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.16em] text-muted">
          Full Name
        </span>
        <input
          autoComplete="name"
          value={values.fullName}
          onChange={(event) =>
            setValues((current) => ({ ...current, fullName: event.target.value }))
          }
          className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
        />
        {errors.fullName ? (
          <span className="mt-1 block text-sm text-brass">{errors.fullName}</span>
        ) : null}
      </label>

      <label className="block">
        <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.16em] text-muted">
          Email Address
        </span>
        <input
          type="email"
          value={email}
          readOnly
          className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-muted outline-none"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.16em] text-muted">
          Phone Number
          {values.smsMarketingOptIn ? "" : " (optional)"}
        </span>
        <input
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          value={values.phoneNumber}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              phoneNumber: event.target.value,
            }))
          }
          className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
        />
        {errors.phoneNumber ? (
          <span className="mt-1 block text-sm text-brass">{errors.phoneNumber}</span>
        ) : null}
      </label>

      <fieldset className="space-y-3">
        <legend className="font-display text-xs uppercase tracking-[0.16em] text-muted">
          Mailing Address (optional)
        </legend>
        <label className="block">
          <span className="mb-1.5 block text-xs text-muted">Street Address</span>
          <input
            autoComplete="street-address"
            value={values.streetAddress}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                streetAddress: event.target.value,
              }))
            }
            className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
          />
          {errors.streetAddress ? (
            <span className="mt-1 block text-sm text-brass">
              {errors.streetAddress}
            </span>
          ) : null}
        </label>
        <div className="grid grid-cols-[1fr_4.25rem_5.25rem] gap-2">
          <label className="block">
            <span className="mb-1.5 block text-xs text-muted">City</span>
            <input
              autoComplete="address-level2"
              value={values.city}
              onChange={(event) =>
                setValues((current) => ({ ...current, city: event.target.value }))
              }
              className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
            />
            {errors.city ? (
              <span className="mt-1 block text-sm text-brass">{errors.city}</span>
            ) : null}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs text-muted">State</span>
            <input
              autoComplete="address-level1"
              maxLength={2}
              value={values.state}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  state: event.target.value
                    .replace(/[^a-zA-Z]/g, "")
                    .slice(0, 2)
                    .toUpperCase(),
                }))
              }
              className="min-h-12 w-full rounded-xl border border-line bg-recessed px-2 text-center uppercase text-offwhite outline-none focus:border-olive"
            />
            {errors.state ? (
              <span className="mt-1 block text-sm text-brass">{errors.state}</span>
            ) : null}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs text-muted">ZIP</span>
            <input
              autoComplete="postal-code"
              inputMode="numeric"
              maxLength={5}
              value={values.zipCode}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  zipCode: event.target.value.replace(/\D/g, "").slice(0, 5),
                }))
              }
              className="min-h-12 w-full rounded-xl border border-line bg-recessed px-2 text-offwhite outline-none focus:border-olive"
            />
            {errors.zipCode ? (
              <span className="mt-1 block text-sm text-brass">{errors.zipCode}</span>
            ) : null}
          </label>
        </div>
      </fieldset>

      <label className="flex items-start gap-3 rounded-xl border border-line bg-recessed px-3 py-3">
        <input
          type="checkbox"
          checked={values.emailMarketingOptIn}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              emailMarketingOptIn: event.target.checked,
            }))
          }
          className="mt-1 h-4 w-4 accent-olive"
        />
        <span className="text-sm leading-5 text-offwhite">
          Send me Root & Republic email updates, guides, and product drops
        </span>
      </label>

      <div className="rounded-xl border border-line bg-recessed px-3 py-3">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={values.smsMarketingOptIn}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                smsMarketingOptIn: event.target.checked,
              }))
            }
            className="mt-1 h-4 w-4 accent-olive"
          />
          <span className="text-sm leading-5 text-offwhite">
            Send me Root & Republic text message updates
          </span>
        </label>
        <p className="mt-2 pl-7 text-xs leading-5 text-muted">
          By checking this box, you agree to receive recurring marketing texts
          from Root & Republic. Msg & data rates may apply. Reply STOP to opt
          out.
        </p>
      </div>

      {formError ? <p className="text-sm text-brass">{formError}</p> : null}
      {saved ? <p className="text-sm font-medium text-brass">{saved}</p> : null}

      <button
        type="submit"
        disabled={pending}
        className="min-h-12 w-full rounded-xl bg-olive font-display text-base uppercase tracking-[0.14em] text-offwhite hover:bg-olive-hover disabled:opacity-70"
      >
        {pending ? "Saving" : submitLabel}
      </button>
    </form>
  );
}
