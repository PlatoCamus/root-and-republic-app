"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SourceBadge } from "@/components/SourceBadge";
import { lookupIngredientMeta } from "@/lib/apothecary";
import {
  combinedItemLabel,
  formatCombinedShoppingList,
} from "@/lib/shopping-list";
import type { ShoppingListPayload } from "@/lib/shopping-store";

export function ShoppingListView() {
  const [list, setList] = useState<ShoppingListPayload | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<
    "all" | "pantry" | "growable" | "forageable"
  >("all");

  async function loadList() {
    const response = await fetch("/api/apothecary/shopping-list");
    const payload = (await response.json()) as {
      shoppingList?: ShoppingListPayload;
      error?: string;
    };
    if (!response.ok || !payload.shoppingList) {
      setError(payload.error || "Could not load the shopping list.");
      return;
    }
    setList(payload.shoppingList);
    setError("");
  }

  useEffect(() => {
    void loadList();
  }, []);

  async function removeEntry(entryId: string) {
    setPending(true);
    try {
      const response = await fetch(
        `/api/apothecary/shopping-list?entryId=${encodeURIComponent(entryId)}`,
        { method: "DELETE" },
      );
      const payload = (await response.json()) as {
        shoppingList?: ShoppingListPayload;
        error?: string;
      };
      if (!response.ok || !payload.shoppingList) {
        setError(payload.error || "Could not remove that recipe.");
        return;
      }
      setList(payload.shoppingList);
    } finally {
      setPending(false);
    }
  }

  async function clearAll() {
    setPending(true);
    try {
      const response = await fetch("/api/apothecary/shopping-list", {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        shoppingList?: ShoppingListPayload;
        error?: string;
      };
      if (!response.ok || !payload.shoppingList) {
        setError(payload.error || "Could not clear the shopping list.");
        return;
      }
      setList(payload.shoppingList);
    } finally {
      setPending(false);
    }
  }

  async function toggleChecked(key: string, checked: boolean) {
    if (!list) {
      return;
    }
    const checkedKeys = checked
      ? [...list.checkedKeys, key]
      : list.checkedKeys.filter((item) => item !== key);
    setList({ ...list, checkedKeys });
    const response = await fetch("/api/apothecary/shopping-list", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ checkedKeys }),
    });
    const payload = (await response.json()) as {
      shoppingList?: ShoppingListPayload;
      error?: string;
    };
    if (!response.ok || !payload.shoppingList) {
      setError(payload.error || "Could not save that check mark.");
      void loadList();
      return;
    }
    setList(payload.shoppingList);
  }

  async function copyList() {
    if (!list) {
      return;
    }
    try {
      await navigator.clipboard.writeText(formatCombinedShoppingList(list.items));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (!list && !error) {
    return (
      <div className="flex h-40 items-center justify-center rounded-2xl border border-line bg-recessed text-sm text-muted">
        Loading shopping list…
      </div>
    );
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

      <section>
        <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
          Apothecary
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
          Shopping List
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Combined ingredients from every recipe you added, with matching units
          merged into one market list.
        </p>
      </section>

      {error ? <p className="text-sm text-brass">{error}</p> : null}

      <section className="rounded-3xl border border-line bg-slate p-4">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Added Recipes
        </h2>
        {!list || list.entries.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No recipes yet. Open a remedy and tap Add to Shopping List.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {list.entries.map((entry) => (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-line bg-recessed px-3 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-offwhite">
                    {entry.recipeTitle}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Family of {entry.familySize} · {entry.months} mo
                  </p>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void removeEntry(entry.id)}
                  className="min-h-10 min-w-10 rounded-xl border border-line text-lg text-brass"
                  aria-label={`Remove ${entry.recipeTitle}`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-3xl border border-line bg-slate p-4">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Combined Shopping List
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              ["all", "All"],
              ["pantry", "Buy / Pantry"],
              ["growable", "Growable"],
              ["forageable", "Forageable"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setSourceFilter(value)}
              className={`min-h-10 rounded-full px-3 font-display text-[10px] uppercase tracking-[0.12em] ${
                sourceFilter === value
                  ? "bg-olive text-brass ring-1 ring-brass"
                  : "border border-line text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {!list || list.items.length === 0 ? (
          <p className="mt-3 text-sm text-muted">The combined list is empty.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {list.items
              .filter((item) => {
                if (sourceFilter === "all") {
                  return true;
                }
                const meta = lookupIngredientMeta(item.name);
                if (item.container) {
                  return sourceFilter === "pantry";
                }
                return meta.source === sourceFilter;
              })
              .map((item) => {
              const checked = list.checkedKeys.includes(item.key);
              const meta = lookupIngredientMeta(item.name);
              return (
                <li key={item.key}>
                  <label className="flex items-start gap-3 rounded-xl border border-line bg-recessed px-3 py-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) =>
                        void toggleChecked(item.key, event.target.checked)
                      }
                      className="mt-1 h-4 w-4 accent-olive"
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span
                        className={`text-sm leading-5 ${
                          checked ? "text-muted line-through" : "text-offwhite"
                        }`}
                      >
                        {combinedItemLabel(item)}
                      </span>
                      {item.container ? null : (
                        <SourceBadge
                          source={meta.source}
                          guideSlug={meta.guideSlug}
                          guideType={meta.guideType}
                        />
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void copyList()}
            className="min-h-12 rounded-xl bg-olive font-display text-xs uppercase tracking-[0.12em] text-offwhite"
          >
            {copied ? "Copied" : "Copy List"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void clearAll()}
            className="min-h-12 rounded-xl border border-line font-display text-xs uppercase tracking-[0.12em] text-offwhite"
          >
            Clear All
          </button>
        </div>
      </section>
    </div>
  );
}
