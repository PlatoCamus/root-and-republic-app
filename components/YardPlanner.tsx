"use client";

import dynamic from "next/dynamic";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  formatArea,
  formatFeet,
  measureYard,
  type LatLng,
} from "@/lib/yard-math";
import type { YardPlanPayload } from "@/lib/yard";

const YardMap = dynamic(
  () => import("@/components/YardMap").then((mod) => mod.YardMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-80 items-center justify-center rounded-2xl border border-line bg-recessed text-sm text-muted">
        Loading satellite map…
      </div>
    ),
  },
);

const DEFAULT_CENTER: LatLng = { lat: 39.8283, lng: -98.5795 };

type YardPlannerProps = {
  defaultAddress: string;
};

export function YardPlanner({ defaultAddress }: YardPlannerProps) {
  const [address, setAddress] = useState(defaultAddress);
  const [center, setCenter] = useState<LatLng>(DEFAULT_CENTER);
  const [points, setPoints] = useState<LatLng[]>([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const measurements = useMemo(() => measureYard(points), [points]);

  useEffect(() => {
    let cancelled = false;

    async function loadYard() {
      try {
        const response = await fetch("/api/planner/yard");
        const payload = (await response.json()) as {
          yard?: YardPlanPayload | null;
          error?: string;
        };
        if (cancelled) {
          return;
        }
        if (!response.ok) {
          setError(payload.error || "Could not load the saved yard.");
          setLoaded(true);
          return;
        }
        if (payload.yard) {
          setPoints(payload.yard.points);
          if (payload.yard.address) {
            setAddress(payload.yard.address);
          }
          if (
            payload.yard.centerLat != null &&
            payload.yard.centerLng != null
          ) {
            setCenter({
              lat: payload.yard.centerLat,
              lng: payload.yard.centerLng,
            });
          } else if (payload.yard.points[0]) {
            setCenter(payload.yard.points[0]);
          }
          setStatus("Saved yard loaded.");
        } else if (defaultAddress) {
          await lookupAddress(defaultAddress, true);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load the saved yard.");
        }
      } finally {
        if (!cancelled) {
          setLoaded(true);
        }
      }
    }

    void loadYard();
    return () => {
      cancelled = true;
    };
    // Initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function lookupAddress(query: string, quiet = false) {
    const q = query.trim();
    if (!q) {
      setError("Enter a street address or ZIP code.");
      return;
    }
    setLookingUp(true);
    setError("");
    if (!quiet) {
      setStatus("");
    }
    try {
      const response = await fetch(
        `/api/planner/geocode?q=${encodeURIComponent(q)}`,
      );
      const payload = (await response.json()) as {
        lat?: number;
        lng?: number;
        displayName?: string;
        error?: string;
      };
      if (!response.ok || payload.lat == null || payload.lng == null) {
        setError(payload.error || "No matching place found.");
        return;
      }
      setCenter({ lat: payload.lat, lng: payload.lng });
      setStatus("Map centered on that location. Tap the yard corners.");
    } catch {
      setError("Could not look up that address.");
    } finally {
      setLookingUp(false);
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("This browser cannot share a location.");
      return;
    }
    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCenter({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setStatus("Map centered on your current location.");
        setLocating(false);
      },
      () => {
        setError("Location permission was denied or unavailable.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }

  async function saveYard() {
    if (points.length < 3) {
      setError("Trace at least three corners before saving the yard.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/planner/yard", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: "Quick Start Yard",
          address: address.trim() || null,
          centerLat: center.lat,
          centerLng: center.lng,
          points,
        }),
      });
      const payload = (await response.json()) as {
        yard?: YardPlanPayload;
        error?: string;
      };
      if (!response.ok || !payload.yard) {
        setError(payload.error || "Could not save the yard.");
        return;
      }
      setStatus("Yard saved.");
    } catch {
      setError("Could not save the yard.");
    } finally {
      setSaving(false);
    }
  }

  function onLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void lookupAddress(address);
  }

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-line bg-slate p-5">
        <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
          Quick Start
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
          Quick Start Yard Planner
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Look up the property, tap the usable yard corners on the satellite
          map, and save the outline. Measurements update as you trace.
        </p>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <form onSubmit={onLookup} className="space-y-3">
          <label className="block">
            <span className="mb-1.5 block font-display text-xs uppercase tracking-[0.16em] text-muted">
              Address or ZIP
            </span>
            <input
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Street address or ZIP code"
              className="min-h-12 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="submit"
              disabled={lookingUp}
              className="min-h-12 rounded-xl bg-olive font-display text-sm uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover disabled:opacity-70"
            >
              {lookingUp ? "Looking up" : "Find Address"}
            </button>
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              className="min-h-12 rounded-xl border border-brass font-display text-sm uppercase tracking-[0.12em] text-brass disabled:opacity-70"
            >
              {locating ? "Locating" : "Use My Location"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-4">
        <p className="mb-3 text-sm text-muted">
          Tap the satellite map to drop brass corners. Drag a pin to adjust it.
        </p>
        {loaded ? (
          <YardMap
            center={center}
            points={points}
            onAddPoint={(point) => {
              setPoints((current) => [...current, point]);
              setStatus("");
              setError("");
            }}
            onMovePoint={(index, point) => {
              setPoints((current) =>
                current.map((item, itemIndex) =>
                  itemIndex === index ? point : item,
                ),
              );
            }}
          />
        ) : (
          <div className="flex h-80 items-center justify-center rounded-2xl border border-line bg-recessed text-sm text-muted">
            Loading yard…
          </div>
        )}

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setPoints((current) => current.slice(0, -1))}
            className="min-h-11 rounded-xl border border-line font-display text-xs uppercase tracking-[0.12em] text-offwhite"
          >
            Undo Point
          </button>
          <button
            type="button"
            onClick={() => {
              setPoints([]);
              setStatus("");
            }}
            className="min-h-11 rounded-xl border border-line font-display text-xs uppercase tracking-[0.12em] text-offwhite"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => void saveYard()}
            disabled={saving}
            className="min-h-11 rounded-xl bg-olive font-display text-xs uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover disabled:opacity-70"
          >
            {saving ? "Saving" : "Save Yard"}
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Live Measurements
        </h2>
        {points.length < 2 ? (
          <p className="mt-3 text-sm text-muted">
            Add corners to see edge lengths, perimeter, and usable area.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            <p className="text-lg font-semibold text-offwhite">
              {points.length >= 3
                ? formatArea(measurements.areaSqFt)
                : "Add a third corner to close the yard."}
            </p>
            <p className="text-sm text-muted">
              Perimeter {formatFeet(measurements.perimeterFt)}
            </p>
            <ul className="space-y-1 text-sm text-offwhite">
              {measurements.edgesFeet.map((length, index) => (
                <li key={`${index}-${length}`}>
                  Side {index + 1}: {formatFeet(length)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {error ? <p className="text-sm text-brass">{error}</p> : null}
      {status ? <p className="text-sm text-muted">{status}</p> : null}
    </div>
  );
}
