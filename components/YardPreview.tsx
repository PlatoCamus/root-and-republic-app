"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  drawFarmSimScene,
  fitCamera,
  hitElement,
  screenToWorld,
  type Camera,
} from "@/lib/farm-sim-draw";
import {
  fetchPlannedCropSlugs,
  postPlannedCrops,
} from "@/lib/planned-crops-client";
import {
  bedIsOnCalendar,
  calendarActionLabel,
  cropNamesForSlugs,
  formatAddedToCalendarNote,
  growCardSlugsForBed,
  plantedCalendarBeds,
} from "@/lib/yard-calendar";
import { cropMeta, plantedCrops } from "@/lib/yard-crops";
import {
  computeExclusionSummary,
  formatArea,
  formatSqFt,
  projectPolygonsToLocalFeet,
  type LatLng,
} from "@/lib/yard-math";
import type { YardElement, YardExclusion } from "@/lib/yard-model";

type YardPreviewProps = {
  points: LatLng[];
  exclusions: YardExclusion[];
  elements: YardElement[];
  canvasRotationDeg: number;
  onEditYard: () => void;
  onStartOver: () => Promise<{ ok: boolean; error?: string }>;
};

const PX_PER_FT = 7;

export function YardPreview({
  points,
  exclusions,
  elements,
  canvasRotationDeg,
  onEditYard,
  onStartOver,
}: YardPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<Camera>({ x: 0, y: 0, zoom: 1, rotationDeg: 0 });
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState("");
  const [plannedSlugs, setPlannedSlugs] = useState<string[]>([]);
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null);
  const [calendarNote, setCalendarNote] = useState("");
  const [calendarBusyId, setCalendarBusyId] = useState<string | null>(null);
  const projection = useMemo(
    () => projectPolygonsToLocalFeet(points, exclusions),
    [points, exclusions],
  );
  const summary = useMemo(
    () => computeExclusionSummary(points, exclusions),
    [points, exclusions],
  );
  const plantedBeds = useMemo(() => plantedCalendarBeds(elements), [elements]);
  const selectedBed =
    plantedBeds.find((element) => element.id === selectedBedId) ?? null;

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) {
      return;
    }
    const update = () => {
      setSize({ width: wrap.clientWidth, height: wrap.clientHeight });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadPlanned() {
      try {
        const slugs = await fetchPlannedCropSlugs();
        if (!cancelled) {
          setPlannedSlugs(slugs);
        }
      } catch {
        // Preview calendar actions stay available if the list cannot load.
      }
    }
    void loadPlanned();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0 || size.height === 0) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(size.width * dpr);
    canvas.height = Math.floor(size.height * dpr);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const camera = fitCamera(
      projection.outer,
      size.width,
      size.height,
      PX_PER_FT,
      canvasRotationDeg,
    );
    cameraRef.current = camera;
    try {
      drawFarmSimScene(ctx, {
        outer: projection.outer,
        exclusions: projection.exclusions,
        elements,
        camera,
        width: size.width,
        height: size.height,
        pxPerFt: PX_PER_FT,
        selectedId: selectedBedId,
      });
    } catch {
      ctx.fillStyle = "#171614";
      ctx.fillRect(0, 0, size.width, size.height);
    }
  }, [
    canvasRotationDeg,
    elements,
    projection.exclusions,
    projection.outer,
    selectedBedId,
    size.height,
    size.width,
  ]);

  useEffect(() => {
    if (!confirmOpen) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !resetting) {
        setConfirmOpen(false);
        setResetError("");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen, resetting]);

  async function confirmStartOver() {
    setResetting(true);
    setResetError("");
    const result = await onStartOver();
    setResetting(false);
    if (!result.ok) {
      setResetError(result.error || "Could not remove the saved yard.");
      return;
    }
    setConfirmOpen(false);
  }

  async function addBedToCalendar(element: YardElement) {
    const slugs = growCardSlugsForBed(element);
    if (slugs.length === 0 || bedIsOnCalendar(slugs, plannedSlugs)) {
      return;
    }
    setCalendarBusyId(element.id);
    setCalendarNote("");
    try {
      const result = await postPlannedCrops(slugs);
      if (!result.ok) {
        setCalendarNote(
          result.error || "Could not add those crops to the planting calendar.",
        );
        return;
      }
      setPlannedSlugs(result.slugs);
      setCalendarNote(formatAddedToCalendarNote(cropNamesForSlugs(slugs)));
    } catch {
      setCalendarNote("Could not add those crops to the planting calendar.");
    } finally {
      setCalendarBusyId(null);
    }
  }

  function onPreviewPointer(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const world = screenToWorld(
      { x: event.clientX - rect.left, y: event.clientY - rect.top },
      cameraRef.current,
      canvas.clientWidth,
      canvas.clientHeight,
      PX_PER_FT,
    );
    const hit = [...elements]
      .reverse()
      .find((element) => hitElement(world, element));
    if (hit && growCardSlugsForBed(hit).length > 0) {
      setSelectedBedId(hit.id);
      setCalendarNote("");
      return;
    }
    onEditYard();
  }

  return (
    <div className="space-y-4 px-4 py-5">
      <section className="rounded-3xl border border-line bg-slate p-4">
        <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
          Farming Sim Yard
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
          Your Yard
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Tap a planted bed to add its crops to the Planting Calendar, or tap
          elsewhere to open the full-screen builder.
        </p>
      </section>

      <div className="overflow-hidden rounded-3xl border border-line bg-header">
        <div ref={wrapRef} className="relative h-72 w-full">
          <canvas
            ref={canvasRef}
            className="farm-sim-canvas h-full w-full touch-none"
            onPointerUp={onPreviewPointer}
            aria-label="Saved yard preview"
          />
        </div>
      </div>

      {selectedBed ? (
        <section className="rounded-2xl border border-line bg-slate p-3">
          <p className="truncate text-sm text-offwhite">{selectedBed.label}</p>
          <p className="mt-1 text-xs text-muted">
            {cropNamesForSlugs(growCardSlugsForBed(selectedBed)).join(" · ")}
          </p>
          <button
            type="button"
            disabled={
              calendarBusyId === selectedBed.id ||
              bedIsOnCalendar(growCardSlugsForBed(selectedBed), plannedSlugs)
            }
            onClick={() => void addBedToCalendar(selectedBed)}
            className={`mt-2 min-h-11 w-full rounded-xl font-display text-xs uppercase tracking-[0.12em] ${
              bedIsOnCalendar(growCardSlugsForBed(selectedBed), plannedSlugs)
                ? "border border-brass bg-olive/40 text-brass"
                : "bg-olive text-offwhite ring-1 ring-brass"
            } disabled:opacity-80`}
          >
            {calendarBusyId === selectedBed.id
              ? "Adding"
              : calendarActionLabel(
                  bedIsOnCalendar(growCardSlugsForBed(selectedBed), plannedSlugs),
                )}
          </button>
        </section>
      ) : null}

      {plantedBeds.length > 0 ? (
        <section className="rounded-3xl border border-line bg-slate p-4">
          <h2 className="font-display text-sm uppercase tracking-[0.16em] text-muted">
            Planted Beds
          </h2>
          <ul className="mt-3 space-y-2">
            {plantedBeds.map((element) => {
              const slugs = growCardSlugsForBed(element);
              const onCalendar = bedIsOnCalendar(slugs, plannedSlugs);
              const crops = plantedCrops(element.crops, element.crop);
              return (
                <li
                  key={element.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-recessed px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBedId(element.id);
                      setCalendarNote("");
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm text-offwhite">{element.label}</p>
                    <p className="truncate text-xs text-muted">
                      {crops.map((crop) => cropMeta(crop).shortLabel).join(" · ")}
                    </p>
                  </button>
                  <button
                    type="button"
                    disabled={calendarBusyId === element.id || onCalendar}
                    onClick={() => void addBedToCalendar(element)}
                    className={`min-h-10 shrink-0 rounded-xl px-3 font-display text-[10px] uppercase tracking-[0.1em] ${
                      onCalendar
                        ? "border border-brass text-brass"
                        : "bg-olive text-offwhite ring-1 ring-brass"
                    } disabled:opacity-80`}
                  >
                    {calendarBusyId === element.id
                      ? "Adding"
                      : calendarActionLabel(onCalendar)}
                  </button>
                </li>
              );
            })}
          </ul>
          {calendarNote ? (
            <p className="mt-2 text-xs text-muted">{calendarNote}</p>
          ) : null}
        </section>
      ) : null}

      <button
        type="button"
        onClick={onEditYard}
        className="min-h-12 w-full rounded-xl bg-olive font-display text-sm uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover"
      >
        Edit Yard
      </button>

      <button
        type="button"
        onClick={() => {
          setResetError("");
          setConfirmOpen(true);
        }}
        className="min-h-12 w-full rounded-xl border border-rust font-display text-sm uppercase tracking-[0.12em] text-rust hover:bg-rust/10"
      >
        Start Over
      </button>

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
        <p className="mt-3 text-sm text-muted">
          Total Lot − Excluded = Net Usable Yard · {formatArea(summary.usableSqFt)}
        </p>
      </section>

      {confirmOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-header/80 px-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] pt-8 sm:items-center sm:pb-8">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-yard-title"
            aria-describedby="reset-yard-copy"
            className="w-full max-w-md rounded-3xl border border-line bg-slate p-5 shadow-lg"
          >
            <h2
              id="reset-yard-title"
              className="font-display text-xl font-semibold uppercase tracking-[0.08em] text-offwhite"
            >
              Remove saved yard?
            </h2>
            <p
              id="reset-yard-copy"
              className="mt-3 text-sm leading-6 text-muted"
            >
              This clears your saved yard boundary and placed beds so you can
              start fresh. Your account, Planting Calendar, and foraging spots
              stay untouched.
            </p>
            {resetError ? (
              <p className="mt-3 text-sm text-brass">{resetError}</p>
            ) : null}
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                disabled={resetting}
                onClick={() => void confirmStartOver()}
                className="min-h-12 w-full rounded-xl bg-rust px-3 font-display text-xs uppercase tracking-[0.12em] text-offwhite disabled:opacity-70"
              >
                {resetting ? "Removing" : "Remove & Start Over"}
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={() => {
                  setConfirmOpen(false);
                  setResetError("");
                }}
                className="min-h-12 w-full rounded-xl border border-line px-3 font-display text-xs uppercase tracking-[0.12em] text-offwhite disabled:opacity-70"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
