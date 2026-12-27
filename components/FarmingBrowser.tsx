"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GROW_CARDS, growCardMatchesQuery } from "@/lib/farming";

export function FarmingBrowser() {
  const [query, setQuery] = useState("");
  const cards = useMemo(
    () => GROW_CARDS.filter((card) => growCardMatchesQuery(card, query)),
    [query],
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
          Twelve homestead herbs and kitchen crops used in the Apothecary Guide.
        </p>
      </header>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search grow cards"
        className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-sm text-offwhite"
      />
      <div className="space-y-3">
        {cards.map((card) => (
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
        ))}
      </div>
    </div>
  );
}
