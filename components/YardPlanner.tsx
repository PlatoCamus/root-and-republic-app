"use client";

import dynamic from "next/dynamic";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { FarmSimYard } from "@/components/FarmSimYard";
import { YardPreview } from "@/components/YardPreview";
import {
  DEFAULT_LOT_ACRES,
  LOT_PRESETS,
  exclusionBoxAround,
  fallbackHouseRectangle,
  lotBoxAround,
  moveLotEdge,
  polygonCentroidLatLng,
  type LotPresetId,
} from "@/lib/yard-estimator";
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
  const [view, setView] = useState<"map" | "preview">("map");
  const [builderOpen, setBuilderOpen] = useState(false);
  const [traceMode, setTraceMode] = useState<YardTraceMode>("detect");
  const [lotPreset, setLotPreset] = useState<LotPresetId>("quarter");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [locating, setLocating] = useState(false);
  const [detecting, setDetecting] = useState(false);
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
            setView("preview");
            setBuilderOpen(false);
            setStatus("Saved farming sim yard loaded.");
          } else {
            setStatus("Saved yard loaded.");
          }
        }
        if (!cancelled) {
          setLoaded(true);
        }
        if (!payload.yard && defaultAddress) {
          await lookupAddress(defaultAddress, true);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load the saved yard.");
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

  async function detectHouse(tap: LatLng, quiet = false) {
    setDetecting(true);
    setError("");
    if (!quiet) {
      setStatus("Looking up the house footprint…");
    }
    try {
      const response = await fetch(
        `/api/planner/building-footprint?lat=${encodeURIComponent(String(tap.lat))}&lng=${encodeURIComponent(String(tap.lng))}`,
      );
      const payload = (await response.json()) as {
        found?: boolean;
        source?: "osm" | "fallback";
        points?: LatLng[];
        center?: LatLng;
        error?: string;
      };
      const housePoints =
        response.ok && Array.isArray(payload.points) && payload.points.length >= 3
          ? payload.points
          : fallbackHouseRectangle(tap);
      const houseCenter = payload.center ?? polygonCentroidLatLng(housePoints);
      const acres =
        LOT_PRESETS.find((preset) => preset.id === lotPreset)?.acres ??
        DEFAULT_LOT_ACRES;
      setCenter(houseCenter);
      setExclusions((current) => [
        {
          id: current.find((zone) => zone.kind === "house")?.id ?? newId(),
          label: "House",
          kind: "house",
          points: housePoints,
        },
        ...current.filter((zone) => zone.kind !== "house"),
      ]);
      setPoints(lotBoxAround(houseCenter, acres));
      setTraceMode("adjust");
      setStatus(
        payload.source === "osm"
          ? "House detected. Drag the brass corners to snap the yard to your fence lines."
          : "No building outline found. Resize the estimated house and yard box to match your lot.",
      );
    } catch {
      const housePoints = fallbackHouseRectangle(tap);
      setExclusions([
        {
          id: newId(),
          label: "House",
          kind: "house",
          points: housePoints,
        },
      ]);
      setPoints(lotBoxAround(tap, DEFAULT_LOT_ACRES));
      setTraceMode("adjust");
      setStatus(
        "Could not reach the building lookup. Resize the estimated house and yard box.",
      );
    } finally {
      setDetecting(false);
    }
  }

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
      const tap = { lat: payload.lat, lng: payload.lng };
      setCenter(tap);
      await detectHouse(tap, quiet);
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
        const tap = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setCenter(tap);
        setLocating(false);
        void detectHouse(tap);
      },
      () => {
        setError("Location permission was denied or unavailable.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }

  async function persistYard(nextView?: "map" | "preview") {
    if (points.length < 3) {
      setError("Set a yard boundary before saving.");
      return false;
    }
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/planner/yard", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: "Farming Sim Yard",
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

  async function lockInAndOpenSim() {
    const saved = await persistYard("preview");
    if (saved) {
      setBuilderOpen(true);
      setStatus("Yard locked in. Drag homestead pieces onto the grass.");
    }
  }

  async function saveLayout() {
    const saved = await persistYard();
    if (saved) {
      setStatus("Layout saved.");
    }
    return saved;
  }

  async function exitBuilder() {
    const saved = await persistYard("preview");
    if (saved) {
      setBuilderOpen(false);
      setSelectedId(null);
      setStatus("Layout saved.");
    }
  }

  async function resetYard(): Promise<{ ok: boolean; error?: string }> {
    try {
      const response = await fetch("/api/planner/yard", { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        return {
          ok: false,
          error: payload.error || "Could not remove the saved yard.",
        };
      }
      setAddress(defaultAddress);
      setCenter(DEFAULT_CENTER);
      setPoints([]);
      setExclusions([]);
      setElements([]);
      setCanvasRotationDeg(0);
      setView("map");
      setBuilderOpen(false);
      setTraceMode("detect");
      setLotPreset("quarter");
      setSelectedId(null);
      setStatus("");
      setError("");
      setLookingUp(false);
      setLocating(false);
      setDetecting(false);
      setSaving(false);
      if (defaultAddress) {
        await lookupAddress(defaultAddress, true);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: "Could not remove the saved yard." };
    }
  }

  function onLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void lookupAddress(address);
  }

  function applyLotPreset(id: LotPresetId) {
    setLotPreset(id);
    const acres = LOT_PRESETS.find((preset) => preset.id === id)?.acres ?? DEFAULT_LOT_ACRES;
    const house = exclusions.find((zone) => zone.kind === "house");
    const origin = house
      ? polygonCentroidLatLng(house.points)
      : points.length > 0
        ? polygonCentroidLatLng(points)
        : center;
    setPoints(lotBoxAround(origin, acres));
    setTraceMode("adjust");
    setStatus(`${LOT_PRESETS.find((preset) => preset.id === id)?.label} yard box placed. Drag corners to fit the fence.`);
  }

  function addExclusionBox(kind: ExclusionKind) {
    if (kind !== "driveway" && kind !== "deck" && kind !== "shed") {
      return;
    }
    const house = exclusions.find((zone) => zone.kind === "house");
    const origin = house ? polygonCentroidLatLng(house.points) : center;
    const offset =
      kind === "driveway" ? { east: 28, north: -18 } : kind === "deck" ? { east: 0, north: -22 } : { east: -26, north: 16 };
    const preset = EXCLUSION_PRESETS.find((item) => item.kind === kind);
    setExclusions((current) => [
      ...current,
      {
        id: newId(),
        label: preset?.label || kind,
        kind,
        points: exclusionBoxAround(origin, kind, offset.east, offset.north),
      },
    ]);
    setStatus(`${preset?.label || kind} added. Drag its corners to fit.`);
  }

  if (!loaded) {
    return (
      <div className="mx-4 mt-5 flex h-80 items-center justify-center rounded-2xl border border-line bg-recessed text-sm text-muted">
        Loading yard…
      </div>
    );
  }

  if (builderOpen && points.length >= 3) {
    return (
      <div className="fixed inset-0 z-50 h-dvh w-screen overflow-hidden bg-header">
        <FarmSimYard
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
          onExit={() => void exitBuilder()}
          onEditBoundaries={() => {
            setBuilderOpen(false);
            setView("map");
            setTraceMode("adjust");
            setStatus("Edit / re-detect the yard, then open the Farming Sim again.");
            setError("");
          }}
        />
        {error ? (
          <p className="absolute inset-x-3 top-16 z-10 rounded-lg bg-header/90 px-2 py-1 text-sm text-brass">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  if (view === "preview" && points.length >= 3) {
    return (
      <YardPreview
        points={points}
        exclusions={exclusions}
        elements={elements}
        canvasRotationDeg={canvasRotationDeg}
        onEditYard={() => {
          setBuilderOpen(true);
          setError("");
        }}
        onStartOver={resetYard}
      />
    );
  }

  return (
    <div className="space-y-4 px-4 py-5">
      <section className="rounded-3xl border border-line bg-slate p-5">
        <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
          $0 Yard Estimator
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
          Tap Your House
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Search an address or tap your house on the satellite map. We pull a
          free OpenStreetMap footprint, drop a House exclusion, and size a
          resizable yard box you can snap to the fence in a few seconds.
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
              disabled={lookingUp || detecting}
              className="min-h-12 rounded-xl bg-olive font-display text-sm uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover disabled:opacity-70"
            >
              {lookingUp || detecting ? "Looking up" : "Find Address"}
            </button>
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating || detecting}
              className="min-h-12 rounded-xl border border-brass font-display text-sm uppercase tracking-[0.12em] text-brass disabled:opacity-70"
            >
              {locating ? "Locating" : "Use My Location"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-4">
        <p className="mb-3 text-sm text-muted">
          {detecting
            ? "Detecting the house footprint…"
            : "Tap your house on the satellite map. Drag the large brass corners to fit the lot."}
        </p>
        <YardMap
          center={center}
          points={points}
          exclusions={exclusions}
          activeExclusionPoints={[]}
          mode={traceMode}
          detecting={detecting}
          onTapMap={(point) => {
            void detectHouse(point);
          }}
          onMovePoint={(index, point) => {
            setPoints((current) =>
              current.map((item, itemIndex) =>
                itemIndex === index ? point : item,
              ),
            );
          }}
          onMoveMidpoint={(edgeIndex, point) => {
            setPoints((current) => moveLotEdge(current, edgeIndex, point));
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
          onMoveActiveExclusionPoint={() => undefined}
        />

        <div className="mt-3 grid grid-cols-4 gap-2">
          {LOT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyLotPreset(preset.id)}
              className={`min-h-11 rounded-xl font-display text-[11px] uppercase tracking-[0.08em] ${
                lotPreset === preset.id
                  ? "bg-olive text-offwhite"
                  : "border border-line text-offwhite"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => addExclusionBox("driveway")}
            className="min-h-11 rounded-xl border border-line font-display text-[11px] uppercase tracking-[0.08em] text-offwhite"
          >
            + Driveway
          </button>
          <button
            type="button"
            onClick={() => addExclusionBox("deck")}
            className="min-h-11 rounded-xl border border-line font-display text-[11px] uppercase tracking-[0.08em] text-offwhite"
          >
            + Deck
          </button>
          <button
            type="button"
            onClick={() => addExclusionBox("shed")}
            className="min-h-11 rounded-xl border border-line font-display text-[11px] uppercase tracking-[0.08em] text-offwhite"
          >
            + Shed
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setTraceMode("detect");
            setStatus("Tap your house to re-detect the footprint and yard box.");
          }}
          className="mt-3 min-h-11 w-full rounded-xl border border-brass font-display text-xs uppercase tracking-[0.12em] text-brass"
        >
          Edit / Re-detect Yard
        </button>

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
          <p className="mt-3 text-sm text-muted">
            Total Lot − Excluded = Net Usable Yard · {formatArea(summary.usableSqFt)}
          </p>
        ) : (
          <p className="mt-3 text-sm text-muted">
            Tap your house to estimate the yard.
          </p>
        )}
        <button
          type="button"
          onClick={() => void lockInAndOpenSim()}
          disabled={saving || points.length < 3}
          className="mt-4 min-h-12 w-full rounded-xl bg-olive font-display text-sm uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover disabled:opacity-70"
        >
          {saving ? "Saving" : "Open Farming Sim Yard"}
        </button>
      </section>

      {error ? <p className="text-sm text-brass">{error}</p> : null}
      {status ? <p className="text-sm text-muted">{status}</p> : null}
    </div>
  );
}
