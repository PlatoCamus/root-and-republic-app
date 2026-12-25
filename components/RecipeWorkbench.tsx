"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BASE_DURATION_MONTHS,
  BASE_FAMILY_SIZE,
  DURATION_OPTIONS,
  EDUCATIONAL_DISCLAIMER,
  FAMILY_SIZE_MAX,
  FAMILY_SIZE_MIN,
  formatShoppingList,
  scaleRecipeIngredients,
  scaleYield,
  type ApothecaryRecipe,
  type DurationMonths,
} from "@/lib/apothecary";

type RecipeWorkbenchProps = {
  recipe: ApothecaryRecipe;
};

export function RecipeWorkbench({ recipe }: RecipeWorkbenchProps) {
  const [familySize, setFamilySize] = useState(BASE_FAMILY_SIZE);
  const [duration, setDuration] = useState<DurationMonths>(BASE_DURATION_MONTHS);
  const [listOpen, setListOpen] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const ingredients = useMemo(
    () => scaleRecipeIngredients(recipe, familySize, duration),
    [recipe, familySize, duration],
  );
  const yieldLabel = useMemo(
    () => scaleYield(recipe, familySize, duration),
    [recipe, familySize, duration],
  );

  async function copyList() {
    const text = formatShoppingList(recipe, familySize, duration);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/apothecary"
          className="inline-flex min-h-11 items-center font-display text-xs uppercase tracking-[0.14em] text-brass"
        >
          All Remedies
        </Link>
        <Link
          href="/home"
          className="inline-flex min-h-11 items-center font-display text-xs uppercase tracking-[0.14em] text-muted"
        >
          Back to Home
        </Link>
      </div>

      <section className="rounded-2xl border border-brass/70 bg-recessed px-4 py-3">
        <p className="text-xs leading-5 text-muted">{EDUCATIONAL_DISCLAIMER}</p>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
          {recipe.category}
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
          {recipe.title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">{recipe.summary}</p>
        <p className="mt-3 text-sm leading-6 text-offwhite">
          {recipe.traditionalUse}
        </p>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Batch Scaler
        </h2>
        <p className="mt-2 text-sm text-muted">
          Default batch is a family of 4 covering 3 months.
        </p>
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs uppercase tracking-[0.16em] text-muted">
              Family Size
            </span>
            <span className="text-sm text-offwhite">{familySize}</span>
          </div>
          <input
            type="range"
            min={FAMILY_SIZE_MIN}
            max={FAMILY_SIZE_MAX}
            value={familySize}
            onChange={(event) => setFamilySize(Number(event.target.value))}
            className="mt-2 w-full accent-olive"
          />
        </div>
        <div className="mt-4">
          <span className="font-display text-xs uppercase tracking-[0.16em] text-muted">
            Coverage Duration
          </span>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {DURATION_OPTIONS.map((months) => {
              const active = duration === months;
              return (
                <button
                  key={months}
                  type="button"
                  onClick={() => setDuration(months)}
                  className={`min-h-11 rounded-xl font-display text-xs uppercase tracking-[0.12em] ${
                    active
                      ? "bg-olive text-brass ring-1 ring-brass"
                      : "border border-line text-muted"
                  }`}
                >
                  {months} mo
                </button>
              );
            })}
          </div>
        </div>
        <p className="mt-4 text-sm text-offwhite">Yield: {yieldLabel}</p>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
            Ingredients
          </h2>
          <button
            type="button"
            onClick={() => {
              setListOpen(true);
              setCopied(false);
            }}
            className="min-h-11 rounded-xl bg-olive px-3 font-display text-xs uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover"
          >
            Shopping List
          </button>
        </div>
        <ul className="mt-4 space-y-3">
          {ingredients.map((ingredient) => (
            <li key={ingredient.name} className="border-b border-line pb-3 last:border-0">
              <p className="text-sm font-semibold text-offwhite">
                {ingredient.displayAmount}
              </p>
              <p className="text-sm text-muted">{ingredient.name}</p>
              {ingredient.note ? (
                <p className="mt-1 text-xs leading-5 text-brass">{ingredient.note}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Method
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-offwhite">
          {recipe.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Shelf Life & Storage
        </h2>
        <p className="mt-3 text-sm text-offwhite">{recipe.shelfLife}</p>
        <p className="mt-2 text-sm leading-6 text-muted">{recipe.storage}</p>
      </section>

      <section className="rounded-3xl border border-brass/60 bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-brass">
          Safety Notes
        </h2>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-offwhite">
          {recipe.safety.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>

      {listOpen ? (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/60 px-3 pb-24 pt-10">
          <div className="max-h-[80dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-line bg-slate p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-xs uppercase tracking-[0.16em] text-brass">
                  Shopping List
                </p>
                <h2 className="mt-1 font-display text-xl uppercase tracking-[0.06em]">
                  {recipe.title}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Family of {familySize} · {duration} mo
                </p>
              </div>
              <button
                type="button"
                onClick={() => setListOpen(false)}
                className="min-h-11 rounded-xl border border-line px-3 font-display text-xs uppercase tracking-[0.12em] text-muted"
              >
                Close
              </button>
            </div>
            <ul className="mt-4 space-y-2">
              {ingredients.map((ingredient) => {
                const key = ingredient.name;
                const isChecked = Boolean(checked[key]);
                return (
                  <li key={key}>
                    <label className="flex items-start gap-3 rounded-xl border border-line bg-recessed px-3 py-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(event) =>
                          setChecked((current) => ({
                            ...current,
                            [key]: event.target.checked,
                          }))
                        }
                        className="mt-1 h-4 w-4 accent-olive"
                      />
                      <span
                        className={`text-sm leading-5 ${
                          isChecked ? "text-muted line-through" : "text-offwhite"
                        }`}
                      >
                        {ingredient.shoppingName ?? ingredient.name} —{" "}
                        {ingredient.displayAmount}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => void copyList()}
              className="mt-4 min-h-12 w-full rounded-xl bg-olive font-display text-sm uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover"
            >
              {copied ? "Copied" : "Copy Shopping List"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
