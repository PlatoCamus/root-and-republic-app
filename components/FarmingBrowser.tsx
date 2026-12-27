"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  FARMING_FILTERS,
  GROW_CARDS,
  growCardMatchesFilter,
  growCardMatchesQuery,
  type FarmingFilter,
} from "@/lib/farming";

export function FarmingBrowser() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FarmingFilter>("All");
  const cards = useMemo(
    () =>
      GROW_CARDS.filter(
        (card) =>
          growCardMatchesFilter(card, filter) && growCardMatchesQuery(card, query),
      ),
    [filter, query],
  );

  return (
    <div className="space-y-4">
      <Link
        href="/home"
        className="inline-flex min-h-11 items-center font-display text-xs uppercase tracking-[0.14em] text-brass"
      >
        Back to Home
      </Link>
      <header>
        <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
          Farming Guide
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
          Grow Cards
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Backyard crops and apothecary herbs with frost-relative planting,
          grow notes, and calendar schedules.
        </p>
      </header>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search grow cards"
        className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-sm text-offwhite"
      />
      <div className="flex flex-wrap gap-2">
        {FARMING_FILTERS.map((item) => {
          const active = item === filter;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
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
        {cards.length === 0 ? (
          <p className="rounded-2xl border border-line bg-slate px-4 py-4 text-sm text-muted">
            No grow cards match that search.
          </p>
        ) : (
          cards.map((card) => (
            <Link
              key={card.slug}
              href={`/farming/${card.slug}`}
              className="block rounded-2xl border border-line bg-slate px-4 py-4 hover:border-brass"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-lg uppercase tracking-[0.06em] text-offwhite">
                    {card.commonName}
                  </p>
                  <p className="mt-1 text-sm italic text-muted">{card.scientificName}</p>
                </div>
                <span className="rounded-full bg-olive px-2 py-1 font-display text-[10px] uppercase tracking-[0.12em] text-brass">
                  Homegrown
                </span>
              </div>
              <p className="mt-2 text-xs uppercase tracking-[0.12em] text-brass">
                {card.recipeBadge}
              </p>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
