"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  EXPERIENCE_LEVELS,
  FOCUS_TAGS,
  PROPERTY_TYPES,
  type ExperienceLevel,
  type FocusTag,
  type PropertyType,
} from "@/lib/constants";

export type ProfileFormValues = {
  fullName: string;
  zipCode: string;
  propertyType: PropertyType | "";
  lotSize: string;
  householdSize: string;
  primaryFocus: FocusTag[];
  experienceLevel: ExperienceLevel | "";
  marketingOptIn: boolean;
};

type ProfileFormProps = {
  initialValues?: Partial<ProfileFormValues>;
  submitLabel: string;
  successMessage?: string;
  redirectOnSave?: boolean;
};

const EMPTY: ProfileFormValues = {
  fullName: "",
  zipCode: "",
  propertyType: "",
  lotSize: "",
  householdSize: "1",
  primaryFocus: [],
  experienceLevel: "",
  marketingOptIn: false,
};

function Chip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-10 rounded-full border px-3 font-display text-xs uppercase tracking-[0.12em] ${
        selected
          ? "border-olive bg-olive text-offwhite"
          : "border-line bg-recessed text-muted"
      }`}
    >
      {label}
    </button>
  );
}

export function ProfileForm({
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

  function toggleFocus(tag: FocusTag) {
    setValues((current) => ({
      ...current,
      primaryFocus: current.primaryFocus.includes(tag)
        ? current.primaryFocus.filter((item) => item !== tag)
        : [...current.primaryFocus, tag],
    }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrors({});
    setFormError("");
    setSaved("");

    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        householdSize: Number(values.householdSize),
      }),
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
          ZIP Code
        </span>
        <input
          inputMode="numeric"
          maxLength={5}
          value={values.zipCode}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              zipCode: event.target.value.replace(/\D/g, "").slice(0, 5),
            }))
          }
          className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
        />
        {errors.zipCode ? (
          <span className="mt-1 block text-sm text-brass">{errors.zipCode}</span>
        ) : null}
      </label>

      <fieldset>
        <legend className="mb-2 font-display text-xs uppercase tracking-[0.16em] text-muted">
          Property Type
        </legend>
        <div className="flex flex-wrap gap-2">
          {PROPERTY_TYPES.map((type) => (
            <Chip
              key={type}
              label={type}
              selected={values.propertyType === type}
              onClick={() =>
                setValues((current) => ({ ...current, propertyType: type }))
              }
            />
          ))}
        </div>
        {errors.propertyType ? (
          <span className="mt-1 block text-sm text-brass">{errors.propertyType}</span>
        ) : null}
      </fieldset>

      <label className="block">
        <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.16em] text-muted">
          Lot Size
        </span>
        <input
          value={values.lotSize}
          placeholder="0.5 Acre"
          onChange={(event) =>
            setValues((current) => ({ ...current, lotSize: event.target.value }))
          }
          className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
        />
        {errors.lotSize ? (
          <span className="mt-1 block text-sm text-brass">{errors.lotSize}</span>
        ) : null}
      </label>

      <label className="block">
        <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.16em] text-muted">
          Household Size
        </span>
        <input
          type="number"
          min={1}
          max={30}
          value={values.householdSize}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              householdSize: event.target.value,
            }))
          }
          className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
        />
        {errors.householdSize ? (
          <span className="mt-1 block text-sm text-brass">{errors.householdSize}</span>
        ) : null}
      </label>

      <fieldset>
        <legend className="mb-2 font-display text-xs uppercase tracking-[0.16em] text-muted">
          Primary Focus
        </legend>
        <div className="flex flex-wrap gap-2">
          {FOCUS_TAGS.map((tag) => (
            <Chip
              key={tag}
              label={tag}
              selected={values.primaryFocus.includes(tag)}
              onClick={() => toggleFocus(tag)}
            />
          ))}
        </div>
        {errors.primaryFocus ? (
          <span className="mt-1 block text-sm text-brass">{errors.primaryFocus}</span>
        ) : null}
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-display text-xs uppercase tracking-[0.16em] text-muted">
          Experience Level
        </legend>
        <div className="flex flex-wrap gap-2">
          {EXPERIENCE_LEVELS.map((level) => (
            <Chip
              key={level}
              label={level}
              selected={values.experienceLevel === level}
              onClick={() =>
                setValues((current) => ({ ...current, experienceLevel: level }))
              }
            />
          ))}
        </div>
        {errors.experienceLevel ? (
          <span className="mt-1 block text-sm text-brass">
            {errors.experienceLevel}
          </span>
        ) : null}
      </fieldset>

      <label className="flex items-start gap-3 rounded-xl border border-line bg-recessed px-3 py-3">
        <input
          type="checkbox"
          checked={values.marketingOptIn}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              marketingOptIn: event.target.checked,
            }))
          }
          className="mt-1 h-4 w-4 accent-olive"
        />
        <span className="text-sm leading-5 text-offwhite">
          Send me Root & Republic product & launch updates
        </span>
      </label>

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
