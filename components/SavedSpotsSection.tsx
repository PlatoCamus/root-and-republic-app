"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MapHandoff } from "@/components/MapHandoff";
import type { SavedSpotPayload } from "@/lib/field-notes";

function clipText(value: string): string {
  const text = value.trim();
  if (text.length <= 90) {
    return text;
  }
  return `${text.slice(0, 87).trimEnd()}…`;
}

export function SavedSpotsSection() {
  const [spots, setSpots] = useState<SavedSpotPayload[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadSpots() {
      try {
        const response = await fetch("/api/survival/field-notes?pinned=1");
        const payload = (await response.json()) as {
          spots?: SavedSpotPayload[];
          error?: string;
        };
        if (!cancelled && payload.spots) {
          setSpots(payload.spots);
        } else if (!cancelled && payload.error) {
          setError(payload.error);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load saved spots.");
        }
      } finally {
        if (!cancelled) {
          setLoaded(true);
        }
      }
    }
    void loadSpots();
    return () => {
      cancelled = true;
    };
  }, []);

  async function deleteSpot(spot: SavedSpotPayload) {
    const response = await fetch(
      `/api/survival/field-notes?id=${encodeURIComponent(spot.id)}&plantSlug=${encodeURIComponent(spot.plantSlug)}&pinned=1`,
      { method: "DELETE" },
    );
    const payload = (await response.json()) as {
      spots?: SavedSpotPayload[];
      error?: string;
    };
    if (!response.ok || !payload.spots) {
      setError(payload.error || "Could not delete that spot.");
      return;
    }
    setSpots(payload.spots);
  }

  return (
    <section className="rounded-3xl border border-line bg-slate p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          My Saved Spots
        </h2>
        <p className="text-xs text-muted">GPS pins from Field Notes</p>
      </div>
      {!loaded ? (
        <p className="mt-3 text-sm text-muted">Loading saved spots…</p>
      ) : spots.length === 0 ? (
        <p className="mt-3 text-sm leading-6 text-muted">
          No GPS-pinned spots yet. Open any Foraging Card and tap Pin My GPS
          inside My Field Notes to save a location here.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {spots.map((spot) => (
            <li
              key={spot.id}
              className="rounded-2xl border border-line bg-recessed px-3 py-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/survival/foraging/${spot.plantSlug}`}
                    className="font-display text-sm uppercase tracking-[0.08em] text-brass"
                  >
                    {spot.plantName}
                  </Link>
                  {spot.locationLabel ? (
                    <p className="mt-1 text-sm text-offwhite">{spot.locationLabel}</p>
                  ) : null}
                  {spot.spot && spot.spot !== spot.locationLabel ? (
                    <p
                      className={`mt-1 text-sm ${
                        spot.locationLabel ? "text-muted" : "text-offwhite"
                      }`}
                    >
                      {clipText(spot.spot)}
                    </p>
                  ) : null}
                  <p className="mt-1 text-xs uppercase tracking-[0.12em] text-muted">
                    {new Date(spot.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                  {spot.latitude != null && spot.longitude != null ? (
                    <MapHandoff
                      latitude={spot.latitude}
                      longitude={spot.longitude}
                      accuracyMeters={spot.accuracyMeters}
                      locationLabel={spot.locationLabel}
                      plantName={spot.plantName}
                    />
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => void deleteSpot(spot)}
                  className="min-h-10 min-w-10 rounded-xl border border-line text-lg text-brass"
                  aria-label="Delete saved spot"
                >
                  ×
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {error ? <p className="mt-2 text-sm text-brass">{error}</p> : null}
    </section>
  );
}
