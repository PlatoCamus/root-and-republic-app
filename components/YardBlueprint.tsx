"use client";

import {
  PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CropIcon, CropIconSvg } from "@/components/CropIcon";
import {
  CROP_CATALOG,
  elementCanvasLabel,
  isPlantableKind,
  suggestedCropLabel,
  type CropKey,
} from "@/lib/yard-crops";
import {
  ELEMENT_PRESETS,
  plannedSpaceSqFt,
  type YardElement,
  type YardExclusion,
} from "@/lib/yard-model";
import {
  computeExclusionSummary,
  formatFeet,
  formatSqFt,
  localDistanceFeet,
  localPolygonCentroid,
  projectPolygonsToLocalFeet,
  type LatLng,
  type LocalPoint,
} from "@/lib/yard-math";
import {
  LAYOUT_VERSION,
  canvasPaddingFt,
  clampUnrotatedOrigin,
  localFeetToSvg,
  normalizeDegrees,
  pointerAngleDeg,
  svgPointToLocalFeet,
  unrotatedCenter,
} from "@/lib/yard-rotation";

type YardBlueprintProps = {
  points: LatLng[];
  exclusions: YardExclusion[];
  elements: YardElement[];
  canvasRotationDeg: number;
  selectedId: string | null;
  saving: boolean;
  savedMessage: string;
  onSelect: (id: string | null) => void;
  onChangeElements: (elements: YardElement[]) => void;
  onChangeCanvasRotation: (degrees: number) => void;
  onSave: () => void;
  onEditBoundaries: () => void;
};

type DragState =
  | {
      mode: "move";
      id: string;
      offsetX: number;
      offsetY: number;
    }
  | {
      mode: "rotate-block";
      id: string;
    }
  | {
      mode: "rotate-canvas";
    };

const QUICK_ANGLES = [0, 45, 90, 135, 180, 270];

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `el-${Date.now()}-${Math.round(Math.random() * 1_000_000)}`;
}

function toSvg(point: LocalPoint, heightFt: number, padFt: number): LocalPoint {
  return localFeetToSvg(point, heightFt, padFt);
}

function polygonPath(points: LocalPoint[], heightFt: number, padFt: number): string {
  if (points.length === 0) {
    return "";
  }
  return (
    points
      .map((point, index) => {
        const svg = toSvg(point, heightFt, padFt);
        return `${index === 0 ? "M" : "L"} ${svg.x} ${svg.y}`;
      })
      .join(" ") + " Z"
  );
}

function clientToSvgPoint(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
): LocalPoint | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) {
    return null;
  }
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const svgPoint = point.matrixTransform(ctm.inverse());
  return { x: svgPoint.x, y: svgPoint.y };
}

function scaleBarFeet(widthFt: number): number {
  if (widthFt >= 80) return 20;
  if (widthFt >= 40) return 10;
  return 5;
}

function CropPicker({
  value,
  onChange,
}: {
  value: CropKey;
  onChange: (crop: CropKey) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {CROP_CATALOG.map((crop) => {
        const active = crop.key === value;
        return (
          <button
            key={crop.key}
            type="button"
            onClick={() => onChange(crop.key)}
            className={`flex min-h-14 flex-col items-center justify-center rounded-xl px-1 py-1 ${
              active ? "bg-olive ring-1 ring-brass" : "border border-line"
            }`}
          >
            {crop.key === "none" ? (
              <span className="text-[10px] uppercase tracking-[0.12em] text-muted">None</span>
            ) : (
              <CropIcon crop={crop.key} size={20} title={crop.label} />
            )}
            <span className="mt-1 text-[10px] text-offwhite">{crop.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function YardBlueprint({
  points,
  exclusions,
  elements,
  canvasRotationDeg,
  selectedId,
  saving,
  savedMessage,
  onSelect,
  onChangeElements,
  onChangeCanvasRotation,
  onSave,
  onEditBoundaries,
}: YardBlueprintProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [scaleBarPx, setScaleBarPx] = useState(48);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState("Custom");
  const [customWidth, setCustomWidth] = useState("4");
  const [customLength, setCustomLength] = useState("4");
  const [customCrop, setCustomCrop] = useState<CropKey>("none");
  const [customNameTouched, setCustomNameTouched] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [pendingPlant, setPendingPlant] = useState<{
    kind: YardElement["kind"];
    widthFt: number;
    lengthFt: number;
    crop: CropKey;
    label: string;
    nameTouched: boolean;
  } | null>(null);
  const [zoom, setZoom] = useState(1);

  const projection = useMemo(
    () => projectPolygonsToLocalFeet(points, exclusions),
    [points, exclusions],
  );
  const summary = useMemo(
    () => computeExclusionSummary(points, exclusions),
    [points, exclusions],
  );
  const plannedSqFt = plannedSpaceSqFt(elements);
  const remainingSqFt = Math.max(0, summary.usableSqFt - plannedSqFt);
  const selected = elements.find((element) => element.id === selectedId) ?? null;

  const widthFt = Math.max(projection.widthFt, 1);
  const heightFt = Math.max(projection.heightFt, 1);
  const padFt = canvasPaddingFt(widthFt, heightFt);
  const viewWidth = widthFt + padFt * 2;
  const viewHeight = heightFt + padFt * 2;
  const canvasCenter = { x: viewWidth / 2, y: viewHeight / 2 };
  const visibleWidth = viewWidth / zoom;
  const visibleHeight = viewHeight / zoom;
  const viewX = (viewWidth - visibleWidth) / 2;
  const viewY = (viewHeight - visibleHeight) / 2;
  const barFeet = scaleBarFeet(widthFt / zoom);
  const canvasDeg = normalizeDegrees(canvasRotationDeg);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || visibleWidth <= 0) {
      return;
    }
    const update = () => {
      setScaleBarPx(Math.max(28, (barFeet / visibleWidth) * svg.clientWidth));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [barFeet, visibleWidth]);

  function updateElement(id: string, patch: Partial<YardElement>) {
    onChangeElements(
      elements.map((element) =>
        element.id === id ? { ...element, ...patch, layoutVersion: LAYOUT_VERSION } : element,
      ),
    );
  }

  function addElement(
    kind: YardElement["kind"],
    label: string,
    width: number,
    length: number,
    crop: CropKey = "none",
  ) {
    const origin = localPolygonCentroid(projection.outer);
    const next: YardElement = {
      id: newId(),
      label,
      kind,
      xFt: origin.x - width / 2,
      yFt: origin.y - length / 2,
      widthFt: width,
      lengthFt: length,
      rotationDeg: 0,
      crop,
      layoutVersion: LAYOUT_VERSION,
    };
    const clamped = clampUnrotatedOrigin(
      next.xFt,
      next.yFt,
      next.widthFt,
      next.lengthFt,
      next.rotationDeg,
      widthFt,
      heightFt,
    );
    onChangeElements([...elements, { ...next, ...clamped }]);
    onSelect(next.id);
    setPaletteOpen(false);
    setShowCustom(false);
    setPendingPlant(null);
  }

  function localFromEvent(event: { clientX: number; clientY: number }): LocalPoint | null {
    const svg = svgRef.current;
    if (!svg) {
      return null;
    }
    const svgPoint = clientToSvgPoint(svg, event.clientX, event.clientY);
    if (!svgPoint) {
      return null;
    }
    return svgPointToLocalFeet(svgPoint, canvasCenter, canvasDeg, heightFt, padFt);
  }

  function svgFromEvent(event: { clientX: number; clientY: number }): LocalPoint | null {
    const svg = svgRef.current;
    if (!svg) {
      return null;
    }
    const svgPoint = clientToSvgPoint(svg, event.clientX, event.clientY);
    if (!svgPoint) {
      return null;
    }
    return svgPoint;
  }

  function onPointerDown(
    event: ReactPointerEvent<SVGGElement>,
    element: YardElement,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const local = localFromEvent(event);
    if (!local) {
      return;
    }
    dragRef.current = {
      mode: "move",
      id: element.id,
      offsetX: local.x - element.xFt,
      offsetY: local.y - element.yFt,
    };
    onSelect(element.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onRotateHandleDown(
    event: ReactPointerEvent<SVGCircleElement>,
    element: YardElement,
  ) {
    event.preventDefault();
    event.stopPropagation();
    dragRef.current = { mode: "rotate-block", id: element.id };
    onSelect(element.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent<SVGElement>) {
    const drag = dragRef.current;
    if (!drag) {
      return;
    }
    if (drag.mode === "rotate-canvas") {
      const svgPoint = svgFromEvent(event);
      if (!svgPoint) {
        return;
      }
      onChangeCanvasRotation(pointerAngleDeg(svgPoint, canvasCenter));
      return;
    }
    if (drag.mode === "rotate-block") {
      const current = elements.find((element) => element.id === drag.id);
      const svgPoint = svgFromEvent(event);
      if (!current || !svgPoint) {
        return;
      }
      const local = svgPointToLocalFeet(
        svgPoint,
        canvasCenter,
        canvasDeg,
        heightFt,
        padFt,
      );
      const center = unrotatedCenter(
        current.xFt,
        current.yFt,
        current.widthFt,
        current.lengthFt,
      );
      const centerSvg = localFeetToSvg(center, heightFt, padFt);
      const pointerSvg = localFeetToSvg(local, heightFt, padFt);
      updateElement(current.id, {
        rotationDeg: pointerAngleDeg(pointerSvg, centerSvg),
      });
      return;
    }
    const local = localFromEvent(event);
    if (!local) {
      return;
    }
    const current = elements.find((element) => element.id === drag.id);
    if (!current) {
      return;
    }
    const next = clampUnrotatedOrigin(
      local.x - drag.offsetX,
      local.y - drag.offsetY,
      current.widthFt,
      current.lengthFt,
      current.rotationDeg,
      widthFt,
      heightFt,
    );
    updateElement(drag.id, next);
  }

  function onPointerUp(event: ReactPointerEvent<SVGElement>) {
    if (dragRef.current) {
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  }

  function onDialPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    dragRef.current = { mode: "rotate-canvas" };
    event.currentTarget.setPointerCapture(event.pointerId);
    updateDialFromPointer(event.clientX, event.clientY);
  }

  function updateDialFromPointer(clientX: number, clientY: number) {
    const dial = dialRef.current;
    if (!dial) {
      return;
    }
    const rect = dial.getBoundingClientRect();
    const center = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    onChangeCanvasRotation(pointerAngleDeg({ x: clientX, y: clientY }, center));
  }

  const gridLines: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> =
    [];
  for (let x = 0; x <= widthFt + 0.01; x += 5) {
    const svgX = x + padFt;
    gridLines.push({
      x1: svgX,
      y1: padFt,
      x2: svgX,
      y2: heightFt + padFt,
      major: x % 10 === 0,
    });
  }
  for (let y = 0; y <= heightFt + 0.01; y += 5) {
    const svgY = heightFt - y + padFt;
    gridLines.push({
      x1: padFt,
      y1: svgY,
      x2: widthFt + padFt,
      y2: svgY,
      major: y % 10 === 0,
    });
  }

  return (
    <div className="space-y-4">
      <section className="rounded-3xl border border-line bg-slate p-5">
        <div>
          <p className="font-display text-xs uppercase tracking-[0.18em] text-brass">
            Yard Canvas
          </p>
          <h1 className="mt-2 font-display text-2xl font-semibold uppercase tracking-[0.08em]">
            2D Yard Blueprint
          </h1>
        </div>
        <button
          type="button"
          onClick={onEditBoundaries}
          className="mt-4 min-h-11 w-full rounded-xl border border-brass px-3 font-display text-xs uppercase tracking-[0.12em] text-brass"
        >
          Edit Map Boundaries
        </button>
        <p className="mt-3 text-sm leading-6 text-muted">
          Spin the whole yard to line up a crooked property edge, then drag and
          rotate beds independently. Crop icons and labels stay on each block.
        </p>
      </section>

      <section className="rounded-3xl border border-line bg-slate p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setPaletteOpen((open) => !open)}
            className="min-h-11 rounded-xl bg-olive px-3 font-display text-xs uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover"
          >
            + Add to Yard
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZoom((value) => Math.max(1, value - 0.5))}
              className="min-h-11 min-w-11 rounded-xl border border-line font-display text-sm text-offwhite"
              aria-label="Zoom out"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => setZoom((value) => Math.min(4, value + 0.5))}
              className="min-h-11 min-w-11 rounded-xl border border-line font-display text-sm text-offwhite"
              aria-label="Zoom in"
            >
              +
            </button>
          </div>
        </div>

        {paletteOpen ? (
          <div className="mb-3 grid grid-cols-2 gap-2">
            {ELEMENT_PRESETS.map((preset) => (
              <button
                key={preset.kind}
                type="button"
                onClick={() => {
                  if (preset.kind === "custom") {
                    setShowCustom(true);
                    setPendingPlant(null);
                    return;
                  }
                  if (isPlantableKind(preset.kind)) {
                    setPendingPlant({
                      kind: preset.kind,
                      widthFt: preset.widthFt,
                      lengthFt: preset.lengthFt,
                      crop: "none",
                      label: preset.label,
                      nameTouched: false,
                    });
                    setShowCustom(false);
                    return;
                  }
                  addElement(
                    preset.kind,
                    preset.label,
                    preset.widthFt,
                    preset.lengthFt,
                  );
                }}
                className="min-h-11 rounded-xl border border-line px-2 text-left text-sm text-offwhite"
              >
                <span className="block font-medium">{preset.label}</span>
                <span className="text-xs text-muted">
                  {preset.kind === "custom"
                    ? "Set size"
                    : `${preset.widthFt} × ${preset.lengthFt} ft`}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        {pendingPlant ? (
          <div className="mb-3 space-y-3 rounded-2xl border border-line bg-recessed p-3">
            <p className="font-display text-xs uppercase tracking-[0.12em] text-muted">
              Plant {pendingPlant.kind === "raised_bed" ? "Raised Bed" : "Garden Plot"}
            </p>
            <CropPicker
              value={pendingPlant.crop}
              onChange={(crop) => {
                const suggestion = suggestedCropLabel(
                  pendingPlant.widthFt,
                  pendingPlant.lengthFt,
                  crop,
                );
                setPendingPlant({
                  ...pendingPlant,
                  crop,
                  label:
                    pendingPlant.nameTouched || !suggestion
                      ? pendingPlant.label
                      : suggestion,
                });
              }}
            />
            <label className="block text-sm">
              <span className="mb-1 block text-xs uppercase tracking-[0.12em] text-muted">
                Name
              </span>
              <input
                value={pendingPlant.label}
                onChange={(event) =>
                  setPendingPlant({
                    ...pendingPlant,
                    label: event.target.value,
                    nameTouched: true,
                  })
                }
                className="min-h-11 w-full rounded-xl border border-line bg-slate px-3 text-offwhite outline-none focus:border-olive"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                const label =
                  pendingPlant.label.trim() ||
                  suggestedCropLabel(
                    pendingPlant.widthFt,
                    pendingPlant.lengthFt,
                    pendingPlant.crop,
                  ) ||
                  "Garden";
                addElement(
                  pendingPlant.kind,
                  label,
                  pendingPlant.widthFt,
                  pendingPlant.lengthFt,
                  pendingPlant.crop,
                );
              }}
              className="min-h-11 w-full rounded-xl bg-olive font-display text-xs uppercase tracking-[0.12em] text-offwhite"
            >
              Place Block
            </button>
          </div>
        ) : null}

        {showCustom ? (
          <div className="mb-3 space-y-2 rounded-2xl border border-line bg-recessed p-3">
            <CropPicker
              value={customCrop}
              onChange={(crop) => {
                setCustomCrop(crop);
                const width = Number(customWidth);
                const length = Number(customLength);
                const suggestion =
                  Number.isFinite(width) && Number.isFinite(length)
                    ? suggestedCropLabel(width, length, crop)
                    : null;
                if (!customNameTouched && suggestion) {
                  setCustomLabel(suggestion);
                }
              }}
            />
            <label className="block text-sm">
              <span className="mb-1 block text-xs uppercase tracking-[0.12em] text-muted">
                Name
              </span>
              <input
                value={customLabel}
                onChange={(event) => {
                  setCustomLabel(event.target.value);
                  setCustomNameTouched(true);
                }}
                className="min-h-11 w-full rounded-xl border border-line bg-slate px-3 text-offwhite outline-none focus:border-olive"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm">
                <span className="mb-1 block text-xs uppercase tracking-[0.12em] text-muted">
                  Width ft
                </span>
                <input
                  inputMode="decimal"
                  value={customWidth}
                  onChange={(event) => setCustomWidth(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-line bg-slate px-3 text-offwhite outline-none focus:border-olive"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs uppercase tracking-[0.12em] text-muted">
                  Length ft
                </span>
                <input
                  inputMode="decimal"
                  value={customLength}
                  onChange={(event) => setCustomLength(event.target.value)}
                  className="min-h-11 w-full rounded-xl border border-line bg-slate px-3 text-offwhite outline-none focus:border-olive"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                const width = Number(customWidth);
                const length = Number(customLength);
                const label =
                  customLabel.trim() ||
                  suggestedCropLabel(width, length, customCrop) ||
                  "Custom";
                if (!Number.isFinite(width) || !Number.isFinite(length) || width <= 0 || length <= 0) {
                  return;
                }
                addElement("custom", label, width, length, customCrop);
              }}
              className="min-h-11 w-full rounded-xl bg-olive font-display text-xs uppercase tracking-[0.12em] text-offwhite"
            >
              Place Custom Block
            </button>
          </div>
        ) : null}

        <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`${viewX} ${viewY} ${visibleWidth} ${visibleHeight}`}
          className="yard-blueprint h-[24rem] w-full touch-none rounded-2xl border border-line"
          role="img"
          aria-label="True-to-scale yard blueprint"
          onPointerDown={() => onSelect(null)}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <defs>
            <pattern
              id="exclusion-hatch"
              width="4"
              height="4"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="4" height="4" fill="#9e472a" fillOpacity="0.28" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="4"
                stroke="#9e472a"
                strokeWidth="1.2"
              />
            </pattern>
          </defs>
          <rect width={viewWidth} height={viewHeight} fill="#171614" />
          <g transform={`rotate(${canvasDeg} ${canvasCenter.x} ${canvasCenter.y})`}>
          {gridLines.map((line, index) => (
            <line
              key={`grid-${index}`}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={line.major ? "#3e3d36" : "#2b2a25"}
              strokeWidth={line.major ? 0.35 : 0.2}
            />
          ))}
          <path
            d={polygonPath(projection.outer, heightFt, padFt)}
            fill="#636b58"
            fillOpacity="0.28"
            stroke="#c48a3a"
            strokeWidth="0.7"
          />
          {projection.outer.map((point, index) => {
            const next = projection.outer[(index + 1) % projection.outer.length];
            if (!next) {
              return null;
            }
            const mid = toSvg(
              { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 },
              heightFt,
              padFt,
            );
            return (
              <text
                key={`edge-${index}`}
                x={mid.x}
                y={mid.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#f6f8f2"
                fontSize="3.2"
                pointerEvents="none"
              >
                {formatFeet(localDistanceFeet(point, next))}
              </text>
            );
          })}
          {projection.exclusions.map((zone) => {
            const centroid = toSvg(
              localPolygonCentroid(zone.localPoints),
              heightFt,
              padFt,
            );
            return (
              <g key={zone.id}>
                <path
                  d={polygonPath(zone.localPoints, heightFt, padFt)}
                  fill="url(#exclusion-hatch)"
                  stroke="#9e472a"
                  strokeWidth="0.6"
                  strokeDasharray="1.6 1.1"
                />
                <text
                  x={centroid.x}
                  y={centroid.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#f6f8f2"
                  fontSize="3.4"
                  pointerEvents="none"
                >
                  {zone.label}
                </text>
              </g>
            );
          })}
          {elements.map((element) => {
            const topLeft = toSvg(
              { x: element.xFt, y: element.yFt + element.lengthFt },
              heightFt,
              padFt,
            );
            const selectedElement = element.id === selectedId;
            const hitPad = Math.max(
              0,
              (14 - Math.min(element.widthFt, element.lengthFt)) / 2,
            );
            const cx = element.widthFt / 2;
            const cy = element.lengthFt / 2;
            const label = elementCanvasLabel(
              element.label,
              element.crop,
              element.widthFt,
              element.lengthFt,
            );
            const showLabel = Math.min(element.widthFt, element.lengthFt) >= 4;
            const iconSize = Math.min(
              3.6,
              Math.max(1.8, Math.min(element.widthFt, element.lengthFt) * 0.28),
            );
            const labelMatch = label.match(/^(\d+(?:\.\d+)?×\d+(?:\.\d+)?)\s+(.+)$/);
            const labelLines = labelMatch ? [labelMatch[1], labelMatch[2]] : [label];
            const longestLine = Math.max(...labelLines.map((line) => line.length), 1);
            const fontSize = Math.max(
              1.15,
              Math.min(2.05, (element.widthFt - 0.8) / (longestLine * 0.62)),
            );
            return (
              <g
                key={element.id}
                transform={`translate(${topLeft.x} ${topLeft.y}) rotate(${element.rotationDeg} ${cx} ${cy})`}
                onPointerDown={(event) => onPointerDown(event, element)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                style={{ touchAction: "none", cursor: "grab" }}
              >
                <rect
                  x={-hitPad}
                  y={-hitPad}
                  width={element.widthFt + hitPad * 2}
                  height={element.lengthFt + hitPad * 2}
                  fill="transparent"
                />
                <rect
                  width={element.widthFt}
                  height={element.lengthFt}
                  rx="0.4"
                  fill={selectedElement ? "#c48a3a" : "#727b65"}
                  fillOpacity="0.92"
                  stroke={selectedElement ? "#f6f8f2" : "#c48a3a"}
                  strokeWidth={selectedElement ? 0.55 : 0.35}
                />
                <clipPath id={`clip-${element.id}`}>
                  <rect
                    x="0.25"
                    y="0.25"
                    width={Math.max(0.5, element.widthFt - 0.5)}
                    height={Math.max(0.5, element.lengthFt - 0.5)}
                    rx="0.3"
                  />
                </clipPath>
                <g
                  transform={`rotate(${-(element.rotationDeg + canvasDeg)} ${cx} ${cy})`}
                  pointerEvents="none"
                  clipPath={`url(#clip-${element.id})`}
                >
                  {element.crop !== "none" ? (
                    <CropIconSvg
                      crop={element.crop}
                      x={cx - iconSize / 2}
                      y={
                        showLabel
                          ? cy - iconSize - (labelLines.length > 1 ? 1.5 : 0.4)
                          : cy - iconSize / 2
                      }
                      size={iconSize}
                    />
                  ) : null}
                  {showLabel
                    ? labelLines.map((line, index) => (
                        <text
                          key={`${element.id}-label-${index}`}
                          x={cx}
                          y={
                            (element.crop !== "none" ? cy + 0.7 : cy) +
                            (index - (labelLines.length - 1) / 2) * (fontSize + 0.25)
                          }
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#171614"
                          fontSize={fontSize}
                        >
                          {line}
                        </text>
                      ))
                    : null}
                </g>
                {selectedElement ? (
                  <g>
                    <line
                      x1={cx}
                      y1={0}
                      x2={cx}
                      y2={-3.2}
                      stroke="#f6f8f2"
                      strokeWidth="0.35"
                    />
                    <circle
                      cx={cx}
                      cy={-3.6}
                      r="1.5"
                      fill="#c48a3a"
                      stroke="#f6f8f2"
                      strokeWidth="0.35"
                      onPointerDown={(event) => onRotateHandleDown(event, element)}
                      style={{ cursor: "grab" }}
                    />
                  </g>
                ) : null}
              </g>
            );
          })}
          </g>
        </svg>
          <div
            className="pointer-events-none absolute right-3 top-3 text-center"
            style={{ transform: `rotate(${canvasDeg}deg)` }}
          >
            <div className="mx-auto h-0 w-0 border-x-[6px] border-b-[10px] border-x-transparent border-b-brass" />
            <p className="mt-1 font-display text-[10px] uppercase tracking-[0.16em] text-offwhite">
              N
            </p>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-3">
            <div className="h-0.5 bg-offwhite" style={{ width: `${scaleBarPx}px` }} />
            <p className="mt-1 text-[10px] text-offwhite">{barFeet} ft</p>
          </div>
        </div>

        <div className="mt-3 rounded-2xl border border-line bg-recessed p-3">
          <div className="flex items-center gap-3">
            <div
              ref={dialRef}
              role="slider"
              aria-label="Rotate yard canvas"
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={Math.round(canvasDeg)}
              tabIndex={0}
              onPointerDown={onDialPointerDown}
              onPointerMove={(event) => {
                if (dragRef.current?.mode === "rotate-canvas") {
                  updateDialFromPointer(event.clientX, event.clientY);
                }
              }}
              onPointerUp={(event) => {
                if (dragRef.current?.mode === "rotate-canvas") {
                  dragRef.current = null;
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  }
                }
              }}
              className="relative h-16 w-16 shrink-0 touch-none rounded-full border border-brass bg-slate"
            >
              <div
                className="absolute left-1/2 top-1/2 h-6 w-0.5 origin-bottom bg-brass"
                style={{
                  transform: `translate(-50%, -100%) rotate(${canvasDeg}deg)`,
                }}
              />
              <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-offwhite" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-[10px] uppercase tracking-[0.14em] text-muted">
                  Canvas Rotation
                </p>
                <p className="font-display text-sm text-offwhite">
                  {Math.round(canvasDeg)}°
                </p>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={Math.round(canvasDeg)}
                onChange={(event) =>
                  onChangeCanvasRotation(Number(event.target.value))
                }
                className="mt-2 w-full accent-olive"
              />
              <button
                type="button"
                onClick={() => onChangeCanvasRotation(0)}
                className="mt-2 min-h-10 w-full rounded-xl border border-line font-display text-[11px] uppercase tracking-[0.12em] text-offwhite"
              >
                Reset 0°
              </button>
            </div>
          </div>
        </div>
      </section>

      {selected ? (
        <section className="rounded-3xl border border-line bg-slate p-4">
          <p className="font-display text-xs uppercase tracking-[0.16em] text-muted">
            Selected Item
          </p>
          {isPlantableKind(selected.kind) ? (
            <div className="mt-3">
              <span className="mb-2 block text-xs uppercase tracking-[0.12em] text-muted">
                Crop
              </span>
              <CropPicker
                value={selected.crop}
                onChange={(crop) => {
                  const previousSuggestion = suggestedCropLabel(
                    selected.widthFt,
                    selected.lengthFt,
                    selected.crop,
                  );
                  const nextSuggestion = suggestedCropLabel(
                    selected.widthFt,
                    selected.lengthFt,
                    crop,
                  );
                  const shouldRename =
                    !selected.label.trim() ||
                    selected.label === previousSuggestion ||
                    selected.label === ELEMENT_PRESETS.find((item) => item.kind === selected.kind)?.label;
                  updateElement(selected.id, {
                    crop,
                    label:
                      shouldRename && nextSuggestion
                        ? nextSuggestion
                        : selected.label,
                  });
                }}
              />
            </div>
          ) : null}
          <label className="mt-3 block">
            <span className="mb-1 block text-xs uppercase tracking-[0.12em] text-muted">
              Name
            </span>
            <input
              value={selected.label}
              onChange={(event) =>
                updateElement(selected.id, { label: event.target.value })
              }
              className="min-h-11 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
            />
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-xs uppercase tracking-[0.12em] text-muted">
                Width ft
              </span>
              <input
                inputMode="decimal"
                value={String(selected.widthFt)}
                onChange={(event) => {
                  const widthFtValue = Number(event.target.value);
                  if (Number.isFinite(widthFtValue) && widthFtValue > 0) {
                    updateElement(selected.id, { widthFt: widthFtValue });
                  }
                }}
                className="min-h-11 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs uppercase tracking-[0.12em] text-muted">
                Length ft
              </span>
              <input
                inputMode="decimal"
                value={String(selected.lengthFt)}
                onChange={(event) => {
                  const lengthFtValue = Number(event.target.value);
                  if (Number.isFinite(lengthFtValue) && lengthFtValue > 0) {
                    updateElement(selected.id, { lengthFt: lengthFtValue });
                  }
                }}
                className="min-h-11 w-full rounded-xl border border-line bg-recessed px-3 text-offwhite outline-none focus:border-olive"
              />
            </label>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.12em] text-muted">
                Block Rotation
              </span>
              <span className="text-sm text-offwhite">
                {Math.round(selected.rotationDeg)}°
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={360}
              step={1}
              value={Math.round(selected.rotationDeg)}
              onChange={(event) =>
                updateElement(selected.id, {
                  rotationDeg: Number(event.target.value),
                })
              }
              className="mt-2 w-full accent-olive"
            />
            <div className="mt-2 grid grid-cols-3 gap-2">
              {QUICK_ANGLES.map((angle) => (
                <button
                  key={angle}
                  type="button"
                  onClick={() => updateElement(selected.id, { rotationDeg: angle })}
                  className="min-h-10 rounded-xl border border-line font-display text-[11px] uppercase tracking-[0.12em] text-offwhite"
                >
                  {angle}°
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChangeElements(elements.filter((element) => element.id !== selected.id));
              onSelect(null);
            }}
            className="mt-3 min-h-11 w-full rounded-xl border border-line font-display text-xs uppercase tracking-[0.12em] text-offwhite"
          >
            Delete
          </button>
        </section>
      ) : null}

      <section className="rounded-3xl border border-line bg-slate p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="font-display text-[10px] uppercase tracking-[0.14em] text-muted">
              Net Usable
            </p>
            <p className="mt-1 text-sm font-semibold text-offwhite">
              {formatSqFt(summary.usableSqFt)}
            </p>
          </div>
          <div>
            <p className="font-display text-[10px] uppercase tracking-[0.14em] text-muted">
              Planned Space
            </p>
            <p className="mt-1 text-sm font-semibold text-offwhite">
              {formatSqFt(plannedSqFt)}
            </p>
          </div>
          <div>
            <p className="font-display text-[10px] uppercase tracking-[0.14em] text-muted">
              Remaining
            </p>
            <p className="mt-1 text-sm font-semibold text-offwhite">
              {formatSqFt(remainingSqFt)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="mt-4 min-h-12 w-full rounded-xl bg-olive font-display text-sm uppercase tracking-[0.12em] text-offwhite hover:bg-olive-hover disabled:opacity-70"
        >
          {saving ? "Saving" : "Save Layout"}
        </button>
        {savedMessage ? (
          <p className="mt-2 text-center text-sm text-muted">{savedMessage}</p>
        ) : null}
      </section>
    </div>
  );
}
