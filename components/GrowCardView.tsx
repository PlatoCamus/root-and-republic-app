"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { GrowCard } from "@/lib/farming";

type GrowCardViewProps = {
  card: GrowCard;
};

export function GrowCardView({ card }: GrowCardViewProps) {
  const [planned, setPlanned] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/farming/planned-crops");
        const payload = (await response.json()) as {
          crops?: Array<{ cropSlug: string }>;
        };
        if (!cancelled && payload.crops) {
          setPlanned(payload.crops.some((crop) => crop.cropSlug === card.slug));
        }
      } catch {
        // The button stays in the add state if the planner cannot load.
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [card.slug]);

  async function togglePlanner() {
    setPending(true);
    setError("");
    try {
      const response = planned
        ? await fetch(
            `/api/farming/planned-crops?cropSlug=${encodeURIComponent(card.slug)}`,
            { method: "DELETE" },
          )
        : await fetch("/api/farming/planned-crops", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cropSlug: card.slug }),
          });
      const payload = (await response.json()) as {
        crops?: Array<{ cropSlug: string }>;
        error?: string;
      };
      if (!response.ok || !payload.crops) {
        setError(payload.error || "Could not update the planting calendar.");
        return;
      }
      setPlanned(payload.crops.some((crop) => crop.cropSlug === card.slug));
    } catch {
      setError("Could not update the planting calendar.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/farming"
          className="inline-flex min-h-11 items-center font-display text-xs uppercase tracking-[0.14em] text-brass"
        >
          Farming Guide
        </Link>
        <Link
          href="/home"
          className="inline-flex min-h-11 items-center font-display text-xs uppercase tracking-[0.14em] text-muted"
        >
          Back to Home
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-olive px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.14em] text-brass ring-1 ring-brass">
          Homegrown
        </span>
        <span className="rounded-full border border-brass/70 px-2.5 py-1 font-display text-[10px] uppercase tracking-[0.14em] text-brass">
          {card.recipeBadge}
        </span>
      </div>

      <header>
        <h1 className="font-display text-3xl font-semibold uppercase tracking-[0.08em]">
          {card.commonName}
        </h1>
        <p className="mt-1 text-sm italic text-muted">{card.scientificName}</p>
      </header>

      <figure className="overflow-hidden rounded-3xl border border-line bg-slate p-3">
        <div className="parchment-frame overflow-hidden rounded-2xl p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={card.plate.src}
            alt={card.plate.alt}
            className="mx-auto w-full object-contain"
          />
        </div>
        <figcaption className="mt-2 text-xs leading-5 text-muted">
          {card.plate.caption}
        </figcaption>
      </figure>

      <div className="grid grid-cols-4 gap-2">
        {[
          ["Zones", card.zones],
          ["Sun", card.sun],
          ["Spacing", card.spacing],
          ["Harvest", card.harvestDaysLabel],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-line bg-slate px-2 py-3 text-center"
          >
            <p className="font-display text-[10px] uppercase tracking-[0.14em] text-muted">
              {label}
            </p>
            <p className="mt-1 text-xs font-semibold leading-4 text-offwhite">
              {value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          When to Plant{" "}
          <span className="text-brass">Frost-Relative</span>
        </h2>
        <p className="mt-3 text-sm leading-6 text-offwhite">{card.whenToPlant}</p>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          How to Grow
        </h2>
        <p className="mt-3 text-sm leading-6 text-offwhite">
          <span className="font-semibold">Soil & Water: </span>
          {card.soilAndWater}
        </p>
        <p className="mt-2 text-sm leading-6 text-offwhite">
          <span className="font-semibold">Care: </span>
          {card.care}
        </p>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Harvest & Yield
        </h2>
        <p className="mt-3 text-sm leading-6 text-offwhite">{card.harvestAndYield}</p>
      </section>

      <button
        type="button"
        disabled={pending}
        onClick={() => void togglePlanner()}
        className="min-h-12 w-full rounded-xl bg-olive font-display text-sm uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover disabled:opacity-70"
      >
        {planned
          ? "In Your Planner ✓"
          : `+ Add ${card.commonName} to Yard Planner`}
      </button>
      {planned ? (
        <Link
          href="/planner?view=calendar"
          className="block text-center text-sm text-brass"
        >
          Open Planting Calendar
        </Link>
      ) : null}
      {error ? <p className="text-sm text-brass">{error}</p> : null}
    </div>
  );
}
