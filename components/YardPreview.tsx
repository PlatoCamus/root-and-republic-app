"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { drawFarmSimScene, fitCamera } from "@/lib/farm-sim-draw";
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
};

const PX_PER_FT = 7;

export function YardPreview({
  points,
  exclusions,
  elements,
  canvasRotationDeg,
  onEditYard,
}: YardPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const projection = useMemo(
    () => projectPolygonsToLocalFeet(points, exclusions),
    [points, exclusions],
  );
  const summary = useMemo(
    () => computeExclusionSummary(points, exclusions),
    [points, exclusions],
  );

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
    try {
      drawFarmSimScene(ctx, {
        outer: projection.outer,
        exclusions: projection.exclusions,
        elements,
        camera,
        width: size.width,
        height: size.height,
        pxPerFt: PX_PER_FT,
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
    size.height,
    size.width,
  ]);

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
          Tap the preview or Edit Yard to open the full-screen builder.
        </p>
      </section>

      <button
        type="button"
        onClick={onEditYard}
        className="block w-full overflow-hidden rounded-3xl border border-line bg-header text-left"
        aria-label="Open yard builder"
      >
        <div ref={wrapRef} className="relative h-72 w-full">
          <canvas ref={canvasRef} className="farm-sim-canvas h-full w-full" />
        </div>
      </button>

      <button
        type="button"
        onClick={onEditYard}
        className="min-h-12 w-full rounded-xl bg-olive font-display text-sm uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover"
      >
        Edit Yard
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
    </div>
  );
}
