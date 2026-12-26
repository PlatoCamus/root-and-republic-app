"use client";

import dynamic from "next/dynamic";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { YardBlueprint } from "@/components/YardBlueprint";
import {
  EXCLUSION_PRESETS,
  type ExclusionKind,
  type YardElement,
  type YardExclusion,
  type YardPlanPayload,
} from "@/lib/yard-model";
import {
  computeExclusionSummary,
  formatArea,
  formatSqFt,
  type LatLng,
} from "@/lib/yard-math";
import type { YardTraceMode } from "@/components/YardMap";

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

type ActiveExclusion = {
  kind: ExclusionKind;
  label: string;
  points: LatLng[];
};

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `zone-${Date.now()}-${Math.round(Math.random() * 1_000_000)}`;
}

export function YardPlanner({ defaultAddress }: YardPlannerProps) {
  const [address, setAddress] = useState(defaultAddress);
  const [center, setCenter] = useState<LatLng>(DEFAULT_CENTER);
  const [points, setPoints] = useState<LatLng[]>([]);
  const [exclusions, setExclusions] = useState<YardExclusion[]>([]);
  const [elements, setElements] = useState<YardElement[]>([]);
  const [canvasRotationDeg, setCanvasRotationDeg] = useState(0);
  const [view, setView] = useState<"map" | "canvas">("map");
  const [traceMode, setTraceMode] = useState<YardTraceMode>("outer");
  const [excludeKind, setExcludeKind] = useState<ExclusionKind>("house");
  const [customExcludeLabel, setCustomExcludeLabel] = useState("Custom");
  const [activeExclusion, setActiveExclusion] = useState<ActiveExclusion | null>(
    null,
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const summary = useMemo(
    () => computeExclusionSummary(points, exclusions),
    [points, exclusions],
  );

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
          setExclusions(payload.yard.exclusions ?? []);
          setElements(payload.yard.elements ?? []);
          setCanvasRotationDeg(payload.yard.canvasRotationDeg ?? 0);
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
          if (payload.yard.points.length >= 3) {
            setView("canvas");
            setStatus("Saved yard canvas loaded.");
          } else {
            setStatus("Saved yard loaded.");
          }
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

  async function persistYard(nextView?: "map" | "canvas") {
    if (points.length < 3) {
      setError("Trace at least three corners before saving the yard.");
      return false;
    }
    if (activeExclusion && activeExclusion.points.length > 0) {
      setError("Finish or undo the open exclusion zone before saving.");
      return false;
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
          exclusions,
          elements,
          canvasRotationDeg,
        }),
      });
      const payload = (await response.json()) as {
        yard?: YardPlanPayload;
        error?: string;
      };
      if (!response.ok || !payload.yard) {
        setError(payload.error || "Could not save the yard.");
        return false;
      }
      setPoints(payload.yard.points);
      setExclusions(payload.yard.exclusions);
      setElements(payload.yard.elements);
      setCanvasRotationDeg(payload.yard.canvasRotationDeg ?? 0);
      if (nextView) {
        setView(nextView);
      }
      return true;
    } catch {
      setError("Could not save the yard.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function lockInAndOpenCanvas() {
    const saved = await persistYard("canvas");
    if (saved) {
      setStatus("Yard locked in. Place beds and fixtures on the canvas.");
    }
  }

  async function saveLayout() {
    const saved = await persistYard();
    if (saved) {
      setStatus("Layout saved.");
    }
  }

  function onLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void lookupAddress(address);
  }

  function startExclusion() {
    if (points.length < 3) {
      setError("Trace the outer yard before excluding an area.");
      return;
    }
    const preset = EXCLUSION_PRESETS.find((item) => item.kind === excludeKind);
    const label =
      excludeKind === "other"
        ? customExcludeLabel.trim() || "Custom"
        : preset?.label || "Exclusion";
    setActiveExclusion({ kind: excludeKind, label, points: [] });
    setTraceMode("exclude");
    setError("");
    setStatus(`Tap corners for ${label}.`);
  }

  function finishExclusion() {
    if (!activeExclusion || activeExclusion.points.length < 3) {
      setError("Trace at least three corners for this exclusion zone.");
      return;
    }
    setExclusions((current) => [
      ...current,
      {
        id: newId(),
        label: activeExclusion.label,
        kind: activeExclusion.kind,
        points: activeExclusion.points,
      },
    ]);
    setActiveExclusion(null);
    setTraceMode("outer");
    setStatus(`${activeExclusion.label} excluded from the usable yard.`);
    setError("");
  }

  function undoPoint() {
    if (traceMode === "exclude" && activeExclusion) {
      setActiveExclusion({
        ...activeExclusion,
        points: activeExclusion.points.slice(0, -1),
      });
      return;
    }
    setPoints((current) => current.slice(0, -1));
  }

  if (!loaded) {
    return (
      <div className="mx-4 mt-5 flex h-80 items-center justify-center rounded-2xl border border-line bg-recessed text-sm text-muted">
        Loading yard…
      </div>
    );
  }

  if (view === "canvas" && points.length >= 3) {
    return (
      <div className="flex h-[calc(100dvh-8.85rem-env(safe-area-inset-bottom))] min-h-[30rem] flex-col overflow-hidden">
        <YardBlueprint
          points={points}
          exclusions={exclusions}
          elements={elements}
          canvasRotationDeg={canvasRotationDeg}
          selectedId={selectedId}
          saving={saving}
          savedMessage={status === "Layout saved." ? status : ""}
          onSelect={setSelectedId}
          onChangeElements={setElements}
          onChangeCanvasRotation={setCanvasRotationDeg}
          onSave={() => void saveLayout()}
          onEditBoundaries={() => {
            setView("map");
            setTraceMode("outer");
            setStatus("Adjust the satellite boundaries, then lock the yard in again.");
            setError("");
          }}
        />
        {error ? <p className="px-2 py-1 text-sm text-brass">{error}</p> : null}
      </div>
    );
  }

  const canExclude = points.length >= 3;
  const tracingExclusion = traceMode === "exclude" && activeExclusion;

  return (
    <div className="space-y-4 px-4 py-5">
      <section className="rounded-3xl border border-line bg-slate p-5">
        <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
          Map Trace
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
          Yard Boundary Setup
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Trace the outer lot on the satellite map, then mark houses, driveways,
          and other areas that stay off the usable yard. This map step is
          temporary setup for the 2D canvas.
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
        <div className="mb-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setTraceMode("outer");
              setStatus("Tap the outer lot corners.");
            }}
            className={`min-h-11 rounded-xl font-display text-xs uppercase tracking-[0.12em] ${
              traceMode === "outer"
                ? "bg-olive text-offwhite"
                : "border border-line text-offwhite"
            }`}
          >
            Outer Boundary
          </button>
          <button
            type="button"
            onClick={() => {
              if (!canExclude) {
                setError("Trace at least three outer corners first.");
                return;
              }
              setTraceMode("exclude");
              setError("");
            }}
            disabled={!canExclude}
            className={`min-h-11 rounded-xl font-display text-xs uppercase tracking-[0.12em] disabled:opacity-50 ${
              traceMode === "exclude"
                ? "bg-rust text-offwhite"
                : "border border-line text-offwhite"
            }`}
          >
            + Exclude Area
          </button>
        </div>

        {traceMode === "exclude" ? (
          <div className="mb-3 space-y-2">
            <div className="flex flex-wrap gap-2">
              {EXCLUSION_PRESETS.map((preset) => (
                <button
                  key={preset.kind}
                  type="button"
                  onClick={() => setExcludeKind(preset.kind)}
                  className={`min-h-10 rounded-full px-3 text-xs ${
                    excludeKind === preset.kind
                      ? "bg-rust text-offwhite"
                      : "border border-line text-offwhite"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            {excludeKind === "other" ? (
              <input
                value={customExcludeLabel}
                onChange={(event) => setCustomExcludeLabel(event.target.value)}
                placeholder="Custom exclusion name"
                className="min-h-11 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
              />
            ) : null}
            {!activeExclusion ? (
              <button
                type="button"
                onClick={startExclusion}
                className="min-h-11 w-full rounded-xl border border-rust font-display text-xs uppercase tracking-[0.12em] text-rust"
              >
                Start {excludeKind === "other" ? "Custom" : EXCLUSION_PRESETS.find((item) => item.kind === excludeKind)?.label} Zone
              </button>
            ) : (
              <p className="text-sm text-muted">
                Tracing {activeExclusion.label}. Tap corners on the satellite
                map, then finish the zone.
              </p>
            )}
          </div>
        ) : (
          <p className="mb-3 text-sm text-muted">
            Tap the satellite map to drop brass corners. Drag a pin to adjust it.
          </p>
        )}

        <YardMap
          center={center}
          points={points}
          exclusions={exclusions}
          activeExclusionPoints={activeExclusion?.points ?? []}
          mode={traceMode}
          onAddPoint={(point) => {
            if (traceMode === "exclude") {
              if (!activeExclusion) {
                setError("Choose a zone type and start the exclusion first.");
                return;
              }
              setActiveExclusion({
                ...activeExclusion,
                points: [...activeExclusion.points, point],
              });
            } else {
              setPoints((current) => [...current, point]);
            }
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
          onMoveExclusionPoint={(exclusionId, index, point) => {
            setExclusions((current) =>
              current.map((zone) =>
                zone.id === exclusionId
                  ? {
                      ...zone,
                      points: zone.points.map((item, itemIndex) =>
                        itemIndex === index ? point : item,
                      ),
                    }
                  : zone,
              ),
            );
          }}
          onMoveActiveExclusionPoint={(index, point) => {
            setActiveExclusion((current) =>
              current
                ? {
                    ...current,
                    points: current.points.map((item, itemIndex) =>
                      itemIndex === index ? point : item,
                    ),
                  }
                : current,
            );
          }}
        />

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={undoPoint}
            className="min-h-11 rounded-xl border border-line font-display text-xs uppercase tracking-[0.12em] text-offwhite"
          >
            Undo Point
          </button>
          {tracingExclusion ? (
            <button
              type="button"
              onClick={finishExclusion}
              className="min-h-11 rounded-xl bg-rust font-display text-xs uppercase tracking-[0.12em] text-offwhite"
            >
              Done with Zone
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (traceMode === "exclude") {
                  setActiveExclusion(null);
                } else {
                  setPoints([]);
                }
                setStatus("");
              }}
              className="min-h-11 rounded-xl border border-line font-display text-xs uppercase tracking-[0.12em] text-offwhite"
            >
              Clear
            </button>
          )}
        </div>

        {exclusions.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {exclusions.map((zone) => (
              <li
                key={zone.id}
                className="flex items-center gap-2 rounded-full border border-rust/70 bg-recessed px-3 py-1 text-xs text-offwhite"
              >
                <span>{zone.label}</span>
                <button
                  type="button"
                  onClick={() =>
                    setExclusions((current) =>
                      current.filter((item) => item.id !== zone.id),
                    )
                  }
                  className="text-brass"
                  aria-label={`Delete ${zone.label} exclusion`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="rounded-3xl border border-line bg-slate p-5">
        <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
          Yard Area
        </h2>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="font-display text-[10px] uppercase tracking-[0.14em] text-muted">
              Total Lot
            </p>
            <p className="mt-1 text-sm font-semibold text-offwhite">
              {formatSqFt(summary.totalLotSqFt)}
            </p>
          </div>
          <div>
            <p className="font-display text-[10px] uppercase tracking-[0.14em] text-muted">
              Excluded
            </p>
            <p className="mt-1 text-sm font-semibold text-offwhite">
              {formatSqFt(summary.excludedSqFt)}
            </p>
          </div>
          <div>
            <p className="font-display text-[10px] uppercase tracking-[0.14em] text-muted">
              Net Usable
            </p>
            <p className="mt-1 text-sm font-semibold text-offwhite">
              {formatSqFt(summary.usableSqFt)}
            </p>
            <p className="text-xs text-muted">
              {summary.usableAcres.toFixed(2)} acres
            </p>
          </div>
        </div>
        {points.length >= 3 ? (
          <p className="mt-3 text-sm text-muted">{formatArea(summary.usableSqFt)}</p>
        ) : (
          <p className="mt-3 text-sm text-muted">
            Add a third outer corner to close the yard.
          </p>
        )}
        <button
          type="button"
          onClick={() => void lockInAndOpenCanvas()}
          disabled={saving || points.length < 3}
          className="mt-4 min-h-12 w-full rounded-xl bg-olive font-display text-sm uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover disabled:opacity-70"
        >
          {saving ? "Saving" : "Lock In & Open Yard Canvas"}
        </button>
      </section>

      {error ? <p className="text-sm text-brass">{error}</p> : null}
      {status ? <p className="text-sm text-muted">{status}</p> : null}
    </div>
  );
}
