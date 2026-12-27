"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SavedSpotsSection } from "@/components/SavedSpotsSection";
import {
  FORAGING_CARDS,
  FORAGING_SAFETY_BANNER,
  foragingCardMatchesQuery,
} from "@/lib/foraging";

export function SurvivalBrowser() {
  const [query, setQuery] = useState("");
  const cards = useMemo(
    () => FORAGING_CARDS.filter((card) => foragingCardMatchesQuery(card, query)),
    [query],
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/home"
          className="inline-flex min-h-11 items-center font-display text-xs uppercase tracking-[0.14em] text-brass"
        >
          Back to Home
        </Link>
      </div>
      <header>
        <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
          Survival Field Guide
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
          Foraging
        </h1>
      </header>
      <section className="rounded-2xl border border-brass/70 bg-recessed px-4 py-3">
        <p className="text-xs leading-5 text-muted">{FORAGING_SAFETY_BANNER}</p>
      </section>
      <SavedSpotsSection />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search foraging cards"
        className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-sm text-offwhite"
      />
      <div className="space-y-3">
        {cards.map((card) => (
          <Link
            key={card.slug}
            href={`/survival/foraging/${card.slug}`}
            className="block rounded-2xl border border-line bg-slate px-4 py-4 hover:border-brass"
          >
            <p className="font-display text-lg uppercase tracking-[0.06em] text-offwhite">
              {card.commonName}
            </p>
            <p className="mt-1 text-sm italic text-muted">{card.scientificName}</p>
            <p className="mt-2 text-xs uppercase tracking-[0.12em] text-brass">
              {card.recipeBadge}
            </p>
          </Link>
        ))}
      </div>
      <section className="rounded-2xl border border-line bg-recessed px-4 py-4">
        <p className="font-display text-xs uppercase tracking-[0.16em] text-muted">
          Coming Soon
        </p>
        <p className="mt-2 text-sm leading-6 text-muted">
          Water, shelter, fire, and emergency checklists will land in later
          Survival Field Guide modules.
        </p>
      </section>
    </div>
  );
}
