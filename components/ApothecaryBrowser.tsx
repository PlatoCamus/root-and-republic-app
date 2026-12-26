"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ShoppingListPayload } from "@/lib/shopping-store";
import {
  APOTHECARY_CATEGORIES,
  APOTHECARY_RECIPES,
  EDUCATIONAL_DISCLAIMER,
  recipeMatchesQuery,
  type ApothecaryCategory,
} from "@/lib/apothecary";

export function ApothecaryBrowser() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ApothecaryCategory>("All");
  const [recipeCount, setRecipeCount] = useState(0);
  const [itemCount, setItemCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function loadCounts() {
      try {
        const response = await fetch("/api/apothecary/shopping-list");
        const payload = (await response.json()) as {
          shoppingList?: ShoppingListPayload;
        };
        if (!cancelled && payload.shoppingList) {
          setRecipeCount(payload.shoppingList.recipeCount);
          setItemCount(payload.shoppingList.itemCount);
        }
      } catch {
        // Header badge stays empty if the list cannot load.
      }
    }
    void loadCounts();
    return () => {
      cancelled = true;
    };
  }, []);

  const recipes = useMemo(() => {
    return APOTHECARY_RECIPES.filter((recipe) => {
      const categoryOk = category === "All" || recipe.category === category;
      return categoryOk && recipeMatchesQuery(recipe, query);
    });
  }, [category, query]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/home"
          className="inline-flex min-h-11 items-center font-display text-xs uppercase tracking-[0.14em] text-brass"
        >
          Back to Home
        </Link>
        <Link
          href="/apothecary/shopping-list"
          className="inline-flex min-h-11 items-center rounded-xl border border-brass px-3 font-display text-xs uppercase tracking-[0.12em] text-brass"
        >
          Shopping List
          {recipeCount > 0 || itemCount > 0 ? (
            <span className="ml-2 rounded-full bg-brass px-1.5 py-0.5 text-[10px] text-charcoal">
              {recipeCount}/{itemCount}
            </span>
          ) : null}
        </Link>
      </div>

      <section className="rounded-2xl border border-brass/70 bg-recessed px-4 py-3">
        <p className="text-xs leading-5 text-muted">{EDUCATIONAL_DISCLAIMER}</p>
      </section>

      <section>
        <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
          Field Guide
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
          Apothecary Guide
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Ten traditional household remedies with batch scaling, storage notes,
          and a cumulative shopping list across recipes.
        </p>
      </section>

      <label className="block">
        <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.16em] text-muted">
          Search remedies
        </span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Fire cider, salve, sleep…"
          className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        {APOTHECARY_CATEGORIES.map((item) => {
          const active = item === category;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`min-h-10 rounded-full px-3 font-display text-[11px] uppercase tracking-[0.12em] ${
                active
                  ? "bg-olive text-brass ring-1 ring-brass"
                  : "border border-line bg-slate text-muted"
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {recipes.length === 0 ? (
          <p className="rounded-2xl border border-line bg-slate px-4 py-4 text-sm text-muted">
            No remedies match that search.
          </p>
        ) : (
          recipes.map((recipe) => (
            <Link
              key={recipe.slug}
              href={`/apothecary/${recipe.slug}`}
              className="block rounded-2xl border border-line bg-slate px-4 py-4 hover:border-brass"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg uppercase tracking-[0.06em] text-offwhite">
                    {recipe.title}
                  </h2>
                  <p className="mt-1 text-sm text-muted">{recipe.summary}</p>
                </div>
                <span className="shrink-0 rounded-full bg-recessed px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.14em] text-brass">
                  {recipe.category}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
