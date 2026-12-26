"use client";

import {
  PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ELEMENT_PRESETS,
  elementFootprint,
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

type YardBlueprintProps = {
  points: LatLng[];
  exclusions: YardExclusion[];
  elements: YardElement[];
  selectedId: string | null;
  saving: boolean;
  savedMessage: string;
  onSelect: (id: string | null) => void;
  onChangeElements: (elements: YardElement[]) => void;
  onSave: () => void;
  onEditBoundaries: () => void;
};

type DragState = {
  id: string;
  offsetX: number;
  offsetY: number;
};

const PAD_FT = 10;

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `el-${Date.now()}-${Math.round(Math.random() * 1_000_000)}`;
}

function toSvg(point: LocalPoint, heightFt: number): LocalPoint {
  return {
    x: point.x + PAD_FT,
    y: heightFt - point.y + PAD_FT,
  };
}

function polygonPath(points: LocalPoint[], heightFt: number): string {
  if (points.length === 0) {
    return "";
  }
  return (
    points
      .map((point, index) => {
        const svg = toSvg(point, heightFt);
        return `${index === 0 ? "M" : "L"} ${svg.x} ${svg.y}`;
      })
      .join(" ") + " Z"
  );
}

function clientToLocalFeet(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
  heightFt: number,
): LocalPoint | null {
  const ctm = svg.getScreenCTM();
  if (!ctm) {
    return null;
  }
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const svgPoint = point.matrixTransform(ctm.inverse());
  return {
    x: svgPoint.x - PAD_FT,
    y: heightFt - (svgPoint.y - PAD_FT),
  };
}

function scaleBarFeet(widthFt: number): number {
  if (widthFt >= 80) return 20;
  if (widthFt >= 40) return 10;
  return 5;
}

export function YardBlueprint({
  points,
  exclusions,
  elements,
  selectedId,
  saving,
  savedMessage,
  onSelect,
  onChangeElements,
  onSave,
  onEditBoundaries,
}: YardBlueprintProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [scaleBarPx, setScaleBarPx] = useState(48);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState("Custom");
  const [customWidth, setCustomWidth] = useState("4");
  const [customLength, setCustomLength] = useState("4");
  const [showCustom, setShowCustom] = useState(false);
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
  const viewWidth = widthFt + PAD_FT * 2;
  const viewHeight = heightFt + PAD_FT * 2;
  const visibleWidth = viewWidth / zoom;
  const visibleHeight = viewHeight / zoom;
  const viewX = (viewWidth - visibleWidth) / 2;
  const viewY = (viewHeight - visibleHeight) / 2;
  const barFeet = scaleBarFeet(widthFt / zoom);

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
        element.id === id ? { ...element, ...patch } : element,
      ),
    );
  }

  function addElement(
    kind: YardElement["kind"],
    label: string,
    width: number,
    length: number,
  ) {
    const footprint = { widthFt: width, lengthFt: length };
    const origin = localPolygonCentroid(projection.outer);
    const next: YardElement = {
      id: newId(),
      label,
      kind,
      xFt: Math.max(0, origin.x - footprint.widthFt / 2),
      yFt: Math.max(0, origin.y - footprint.lengthFt / 2),
      widthFt: width,
      lengthFt: length,
      rotationDeg: 0,
    };
    onChangeElements([...elements, next]);
    onSelect(next.id);
    setPaletteOpen(false);
    setShowCustom(false);
  }

  function onPointerDown(
    event: ReactPointerEvent<SVGGElement>,
    element: YardElement,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const svg = svgRef.current;
    if (!svg) {
      return;
    }
    const local = clientToLocalFeet(
      svg,
      event.clientX,
      event.clientY,
      heightFt,
    );
    if (!local) {
      return;
    }
    dragRef.current = {
      id: element.id,
      offsetX: local.x - element.xFt,
      offsetY: local.y - element.yFt,
    };
    onSelect(element.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent<SVGGElement>) {
    const drag = dragRef.current;
    const svg = svgRef.current;
    if (!drag || !svg) {
      return;
    }
    const local = clientToLocalFeet(
      svg,
      event.clientX,
      event.clientY,
      heightFt,
    );
    if (!local) {
      return;
    }
    const current = elements.find((element) => element.id === drag.id);
    if (!current) {
      return;
    }
    const footprint = elementFootprint(current);
    const nextX = Math.min(
      Math.max(0, local.x - drag.offsetX),
      Math.max(0, widthFt - footprint.widthFt),
    );
    const nextY = Math.min(
      Math.max(0, local.y - drag.offsetY),
      Math.max(0, heightFt - footprint.lengthFt),
    );
    updateElement(drag.id, { xFt: nextX, yFt: nextY });
  }

  function onPointerUp(event: ReactPointerEvent<SVGGElement>) {
    if (dragRef.current) {
      dragRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  }

  const gridLines: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> =
    [];
  for (let x = 0; x <= widthFt + 0.01; x += 5) {
    const svgX = x + PAD_FT;
    gridLines.push({
      x1: svgX,
      y1: PAD_FT,
      x2: svgX,
      y2: heightFt + PAD_FT,
      major: x % 10 === 0,
    });
  }
  for (let y = 0; y <= heightFt + 0.01; y += 5) {
    const svgY = heightFt - y + PAD_FT;
    gridLines.push({
      x1: PAD_FT,
      y1: svgY,
      x2: widthFt + PAD_FT,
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
          Place true-to-scale beds and fixtures on the usable yard. Drag items
          with a finger or mouse, then save the layout.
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

        {showCustom ? (
          <div className="mb-3 space-y-2 rounded-2xl border border-line bg-recessed p-3">
            <label className="block text-sm">
              <span className="mb-1 block text-xs uppercase tracking-[0.12em] text-muted">
                Name
              </span>
              <input
                value={customLabel}
                onChange={(event) => setCustomLabel(event.target.value)}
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
                const label = customLabel.trim() || "Custom";
                if (!Number.isFinite(width) || !Number.isFinite(length) || width <= 0 || length <= 0) {
                  return;
                }
                addElement("custom", label, width, length);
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
            d={polygonPath(projection.outer, heightFt)}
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
            );
            return (
              <g key={zone.id}>
                <path
                  d={polygonPath(zone.localPoints, heightFt)}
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
            const footprint = elementFootprint(element);
            const topLeft = toSvg(
              { x: element.xFt, y: element.yFt + footprint.lengthFt },
              heightFt,
            );
            const selectedElement = element.id === selectedId;
            const hitPad = Math.max(
              0,
              (14 - Math.min(footprint.widthFt, footprint.lengthFt)) / 2,
            );
            return (
              <g
                key={element.id}
                transform={`translate(${topLeft.x} ${topLeft.y})`}
                onPointerDown={(event) => onPointerDown(event, element)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                style={{ touchAction: "none", cursor: "grab" }}
              >
                <rect
                  x={-hitPad}
                  y={-hitPad}
                  width={footprint.widthFt + hitPad * 2}
                  height={footprint.lengthFt + hitPad * 2}
                  fill="transparent"
                />
                <rect
                  width={footprint.widthFt}
                  height={footprint.lengthFt}
                  rx="0.4"
                  fill={selectedElement ? "#c48a3a" : "#727b65"}
                  fillOpacity="0.92"
                  stroke={selectedElement ? "#f6f8f2" : "#c48a3a"}
                  strokeWidth={selectedElement ? 0.55 : 0.35}
                />
                {Math.min(footprint.widthFt, footprint.lengthFt) >= 6 ? (
                  <text
                    x={footprint.widthFt / 2}
                    y={footprint.lengthFt / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#171614"
                    fontSize="2.8"
                    pointerEvents="none"
                  >
                    {element.label}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
          <div className="pointer-events-none absolute right-3 top-3 text-center">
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
      </section>

      {selected ? (
        <section className="rounded-3xl border border-line bg-slate p-4">
          <p className="font-display text-xs uppercase tracking-[0.16em] text-muted">
            Selected Item
          </p>
          <label className="mt-3 block">
            <span className="mb-1 block text-xs uppercase tracking-[0.12em] text-muted">
              Label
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
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                updateElement(selected.id, {
                  rotationDeg: selected.rotationDeg === 0 ? 90 : 0,
                })
              }
              className="min-h-11 rounded-xl border border-brass font-display text-xs uppercase tracking-[0.12em] text-brass"
            >
              Rotate 90°
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeElements(elements.filter((element) => element.id !== selected.id));
                onSelect(null);
              }}
              className="min-h-11 rounded-xl border border-line font-display text-xs uppercase tracking-[0.12em] text-offwhite"
            >
              Delete
            </button>
          </div>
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
