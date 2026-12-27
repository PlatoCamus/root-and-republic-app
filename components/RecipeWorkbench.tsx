"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  BASE_DURATION_MONTHS,
  BASE_FAMILY_SIZE,
  DURATION_OPTIONS,
  EDUCATIONAL_DISCLAIMER,
  FAMILY_SIZE_MAX,
  FAMILY_SIZE_MIN,
  guideHref,
  scaleRecipeIngredients,
  scaleYield,
  type ApothecaryRecipe,
  type DurationMonths,
} from "@/lib/apothecary";
import { SourceBadge } from "@/components/SourceBadge";
import type { ShoppingListPayload } from "@/lib/shopping-store";

type RecipeWorkbenchProps = {
  recipe: ApothecaryRecipe;
};

export function RecipeWorkbench({ recipe }: RecipeWorkbenchProps) {
  const [familySize, setFamilySize] = useState(BASE_FAMILY_SIZE);
  const [duration, setDuration] = useState<DurationMonths>(BASE_DURATION_MONTHS);
  const [added, setAdded] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const [itemCount, setItemCount] = useState(0);
  const [recipeCount, setRecipeCount] = useState(0);

  const ingredients = useMemo(
    () => scaleRecipeIngredients(recipe, familySize, duration),
    [recipe, familySize, duration],
  );
  const yieldLabel = useMemo(
    () => scaleYield(recipe, familySize, duration),
    [recipe, familySize, duration],
  );

  useEffect(() => {
    let cancelled = false;
    async function loadCounts() {
      try {
        const response = await fetch("/api/apothecary/shopping-list");
        const payload = (await response.json()) as {
          shoppingList?: ShoppingListPayload;
        };
        if (!cancelled && payload.shoppingList) {
          setItemCount(payload.shoppingList.itemCount);
          setRecipeCount(payload.shoppingList.recipeCount);
        }
      } catch {
        // Badge counts stay at zero if the list cannot load.
      }
    }
    void loadCounts();
    return () => {
      cancelled = true;
    };
  }, []);

  async function addToShoppingList() {
    setAdding(true);
    setAddError("");
    try {
      const response = await fetch("/api/apothecary/shopping-list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipeSlug: recipe.slug,
          familySize,
          months: duration,
        }),
      });
      const payload = (await response.json()) as {
        shoppingList?: ShoppingListPayload;
        error?: string;
      };
      if (!response.ok || !payload.shoppingList) {
        setAddError(payload.error || "Could not add this recipe.");
        return;
      }
      setAdded(true);
      setItemCount(payload.shoppingList.itemCount);
      setRecipeCount(payload.shoppingList.recipeCount);
    } catch {
      setAddError("Could not add this recipe.");
    } finally {
      setAdding(false);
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
          <Link
            href="/apothecary/shopping-list"
            className="relative inline-flex min-h-11 items-center rounded-xl border border-line px-3 font-display text-xs uppercase tracking-[0.12em] text-offwhite"
          >
            List
            {itemCount > 0 ? (
              <span className="ml-2 rounded-full bg-brass px-1.5 py-0.5 text-[10px] text-charcoal">
                {itemCount}
              </span>
            ) : null}
          </Link>
        </div>
        <button
          type="button"
          onClick={() => void addToShoppingList()}
          disabled={adding}
          className="mt-4 min-h-12 w-full rounded-xl bg-olive font-display text-sm uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover disabled:opacity-70"
        >
          {adding
            ? "Adding"
            : added
              ? "Added to Shopping List"
              : "Add to Shopping List"}
        </button>
        {added ? (
          <p className="mt-2 text-sm text-muted">
            Shopping list now has {recipeCount}{" "}
            {recipeCount === 1 ? "recipe" : "recipes"} and {itemCount}{" "}
            {itemCount === 1 ? "item" : "items"}.
          </p>
        ) : null}
        {addError ? <p className="mt-2 text-sm text-brass">{addError}</p> : null}
        <ul className="mt-4 space-y-3">
          {ingredients.map((ingredient) => {
            const href = guideHref(ingredient.guideType, ingredient.guideSlug);
            return (
              <li key={ingredient.name} className="border-b border-line pb-3 last:border-0">
                <p className="text-sm font-semibold text-offwhite">
                  {ingredient.displayAmount}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {href ? (
                    <Link href={href} className="text-sm text-muted hover:text-brass">
                      {ingredient.name}
                    </Link>
                  ) : (
                    <p className="text-sm text-muted">{ingredient.name}</p>
                  )}
                  <SourceBadge
                    source={ingredient.source}
                    guideSlug={ingredient.guideSlug}
                    guideType={ingredient.guideType}
                  />
                </div>
                {ingredient.note ? (
                  <p className="mt-1 text-xs leading-5 text-brass">{ingredient.note}</p>
                ) : null}
              </li>
            );
          })}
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

    </div>
  );
}
