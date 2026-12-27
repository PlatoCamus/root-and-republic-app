import {
  computeExclusionSummary,
  isValidLatLng,
  type LatLng,
} from "./yard-math";
import {
  isCropKey,
  normalizeCrop,
  normalizeCrops,
  type CropKey,
} from "./yard-crops";
import {
  LAYOUT_VERSION,
  legacyAabbOriginToUnrotated,
  normalizeDegrees,
} from "./yard-rotation";

export const EXCLUSION_KINDS = [
  "house",
  "driveway",
  "deck",
  "shed",
  "other",
] as const;

export const ELEMENT_KINDS = [
  "raised_bed",
  "square_bed",
  "in_ground_row",
  "garden_plot",
  "compost",
  "rain_barrel",
  "chicken_coop",
  "greenhouse",
  "fruit_tree",
  "herb_spiral",
  "custom",
] as const;

export type ExclusionKind = (typeof EXCLUSION_KINDS)[number];
export type ElementKind = (typeof ELEMENT_KINDS)[number];
export type ElementRotation = number;

export type YardExclusion = {
  id: string;
  label: string;
  kind: ExclusionKind;
  points: LatLng[];
};

export type YardElement = {
  id: string;
  label: string;
  kind: ElementKind;
  xFt: number;
  yFt: number;
  widthFt: number;
  lengthFt: number;
  rotationDeg: number;
  crop: CropKey;
  crops: CropKey[];
  layoutVersion: typeof LAYOUT_VERSION;
};

export type YardPlanRecord = {
  id: string;
  user_id: string;
  label: string | null;
  address: string | null;
  center_lat: number | null;
  center_lng: number | null;
  points_json: unknown;
  exclusions_json: unknown;
  elements_json: unknown;
  canvas_rotation_deg: number | null;
  area_sq_ft: number | null;
  perimeter_ft: number | null;
  updated_at: Date;
};

export type YardPlanInput = {
  label: string | null;
  address: string | null;
  centerLat: number | null;
  centerLng: number | null;
  points: LatLng[];
  exclusions: YardExclusion[];
  elements: YardElement[];
  canvasRotationDeg: number;
};

export type YardPlanPayload = {
  id: string;
  label: string | null;
  address: string | null;
  centerLat: number | null;
  centerLng: number | null;
  points: LatLng[];
  exclusions: YardExclusion[];
  elements: YardElement[];
  canvasRotationDeg: number;
  areaSqFt: number | null;
  perimeterFt: number | null;
  excludedSqFt: number;
  usableSqFt: number;
  updatedAt: string;
};

export const EXCLUSION_PRESETS: Array<{
  kind: ExclusionKind;
  label: string;
}> = [
  { kind: "house", label: "House" },
  { kind: "driveway", label: "Driveway" },
  { kind: "deck", label: "Deck / Patio" },
  { kind: "shed", label: "Shed" },
  { kind: "other", label: "Custom" },
];

export const ELEMENT_PRESETS: Array<{
  kind: ElementKind;
  label: string;
  widthFt: number;
  lengthFt: number;
}> = [
  { kind: "raised_bed", label: "Raised Bed", widthFt: 4, lengthFt: 8 },
  { kind: "square_bed", label: "Square Bed", widthFt: 4, lengthFt: 4 },
  { kind: "in_ground_row", label: "In-Ground Row", widthFt: 3, lengthFt: 12 },
  { kind: "chicken_coop", label: "Chicken Coop", widthFt: 8, lengthFt: 10 },
  { kind: "greenhouse", label: "Greenhouse", widthFt: 8, lengthFt: 12 },
  { kind: "fruit_tree", label: "Fruit Tree", widthFt: 10, lengthFt: 10 },
  { kind: "herb_spiral", label: "Herb Spiral", widthFt: 6, lengthFt: 6 },
  { kind: "compost", label: "Compost Bin", widthFt: 4, lengthFt: 4 },
  { kind: "rain_barrel", label: "Rain Barrel", widthFt: 3, lengthFt: 3 },
  { kind: "garden_plot", label: "Garden Plot", widthFt: 10, lengthFt: 10 },
  { kind: "custom", label: "Custom", widthFt: 4, lengthFt: 4 },
];

export const FARM_SIM_TRAY = ELEMENT_PRESETS.filter((preset) =>
  [
    "raised_bed",
    "square_bed",
    "in_ground_row",
    "chicken_coop",
    "greenhouse",
    "fruit_tree",
    "herb_spiral",
    "compost",
    "rain_barrel",
  ].includes(preset.kind),
);

const MAX_EXCLUSIONS = 20;
const MAX_ELEMENTS = 80;
const MAX_POINTS = 40;
const MAX_LABEL = 80;
const MAX_DIMENSION_FT = 500;
const MAX_POSITION_FT = 10_000;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function readOptionalString(value: unknown, max: number): string | null | false {
  if (value == null || value === "") {
    return null;
  }
  if (typeof value !== "string") {
    return false;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.length > max) {
    return false;
  }
  return trimmed;
}

function readRequiredString(value: unknown, max: number): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) {
    return null;
  }
  return trimmed;
}

function readOptionalCoord(
  value: unknown,
  min: number,
  max: number,
): number | null | false {
  if (value == null || value === "") {
    return null;
  }
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric < min || numeric > max) {
    return false;
  }
  return numeric;
}

function readFiniteNumber(value: unknown): number | null {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return null;
  }
  return numeric;
}

function isExclusionKind(value: unknown): value is ExclusionKind {
  return (
    typeof value === "string" &&
    (EXCLUSION_KINDS as readonly string[]).includes(value)
  );
}

function isElementKind(value: unknown): value is ElementKind {
  return (
    typeof value === "string" &&
    (ELEMENT_KINDS as readonly string[]).includes(value)
  );
}

export function parseYardPoints(value: unknown): LatLng[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const points: LatLng[] = [];
  for (const item of value) {
    if (!isValidLatLng(item)) {
      return null;
    }
    points.push({ lat: item.lat, lng: item.lng });
  }
  return points;
}

export function parseYardExclusions(value: unknown): YardExclusion[] | null {
  if (value == null) {
    return [];
  }
  if (!Array.isArray(value)) {
    return null;
  }
  if (value.length > MAX_EXCLUSIONS) {
    return null;
  }

  const exclusions: YardExclusion[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const record = asRecord(item);
    if (!record) {
      return null;
    }
    const id = readRequiredString(record.id, MAX_LABEL);
    const label = readRequiredString(record.label, MAX_LABEL);
    const points = parseYardPoints(record.points);
    if (
      !id ||
      !label ||
      !isExclusionKind(record.kind) ||
      !points ||
      points.length < 3 ||
      points.length > MAX_POINTS ||
      seen.has(id)
    ) {
      return null;
    }
    seen.add(id);
    exclusions.push({
      id,
      label,
      kind: record.kind,
      points,
    });
  }
  return exclusions;
}

export function parseYardElements(value: unknown): YardElement[] | null {
  if (value == null) {
    return [];
  }
  if (!Array.isArray(value)) {
    return null;
  }
  if (value.length > MAX_ELEMENTS) {
    return null;
  }

  const elements: YardElement[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const record = asRecord(item);
    if (!record) {
      return null;
    }
    const id = readRequiredString(record.id, MAX_LABEL);
    const label = readRequiredString(record.label, MAX_LABEL);
    const xFt = readFiniteNumber(record.xFt);
    const yFt = readFiniteNumber(record.yFt);
    const widthFt = readFiniteNumber(record.widthFt);
    const lengthFt =
      readFiniteNumber(record.lengthFt) ?? readFiniteNumber(record.depthFt);
    const rotationRaw =
      record.rotationDeg == null || record.rotationDeg === ""
        ? 0
        : readFiniteNumber(record.rotationDeg);
    if (rotationRaw == null) {
      return null;
    }
    const rotationDeg = normalizeDegrees(rotationRaw);
    const layoutVersion = record.layoutVersion === LAYOUT_VERSION ? LAYOUT_VERSION : 1;
    if (record.crop != null && record.crop !== "" && !isCropKey(record.crop)) {
      return null;
    }
    if (record.crops != null) {
      if (!Array.isArray(record.crops) || record.crops.some((crop) => !isCropKey(crop))) {
        return null;
      }
    }
    const crops = normalizeCrops(record.crops, normalizeCrop(record.crop));
    const crop = crops[0] ?? normalizeCrop(record.crop);
    if (
      !id ||
      !label ||
      !isElementKind(record.kind) ||
      xFt == null ||
      yFt == null ||
      widthFt == null ||
      lengthFt == null ||
      seen.has(id) ||
      xFt < -MAX_DIMENSION_FT ||
      yFt < -MAX_DIMENSION_FT ||
      xFt > MAX_POSITION_FT ||
      yFt > MAX_POSITION_FT ||
      widthFt <= 0 ||
      lengthFt <= 0 ||
      widthFt > MAX_DIMENSION_FT ||
      lengthFt > MAX_DIMENSION_FT
    ) {
      return null;
    }
    const origin =
      layoutVersion < LAYOUT_VERSION && rotationDeg === 90
        ? legacyAabbOriginToUnrotated(xFt, yFt, widthFt, lengthFt)
        : { xFt, yFt };
    seen.add(id);
    elements.push({
      id,
      label,
      kind: record.kind,
      xFt: origin.xFt,
      yFt: origin.yFt,
      widthFt,
      lengthFt,
      rotationDeg,
      crop,
      crops,
      layoutVersion: LAYOUT_VERSION,
    });
  }
  return elements;
}

export function validateYardPayload(
  input: unknown,
): { ok: true; data: YardPlanInput } | { ok: false; error: string } {
  const body = asRecord(input);
  if (!body) {
    return { ok: false, error: "Invalid yard payload." };
  }

  const points = parseYardPoints(body.points);
  if (!points) {
    return { ok: false, error: "Yard corners must be valid map coordinates." };
  }
  if (points.length < 3) {
    return {
      ok: false,
      error: "Trace at least three corners before saving the yard.",
    };
  }
  if (points.length > MAX_POINTS) {
    return { ok: false, error: "Use 40 corners or fewer for this yard outline." };
  }

  const exclusions = parseYardExclusions(
    body.exclusions === undefined ? [] : body.exclusions,
  );
  if (!exclusions) {
    return {
      ok: false,
      error:
        "Each exclusion zone needs an id, label, kind, and at least three map corners.",
    };
  }

  const elements = parseYardElements(
    body.elements === undefined ? [] : body.elements,
  );
  if (!elements) {
    return {
      ok: false,
      error:
        "Each yard element needs an id, label, kind, size in feet, and a rotation from 0 to 360 degrees.",
    };
  }

  const label = readOptionalString(body.label, 80);
  const address = readOptionalString(body.address, 200);
  const centerLat = readOptionalCoord(body.centerLat, -90, 90);
  const centerLng = readOptionalCoord(body.centerLng, -180, 180);

  if (label === false) {
    return { ok: false, error: "Yard label must be 80 characters or fewer." };
  }
  if (address === false) {
    return { ok: false, error: "Address must be 200 characters or fewer." };
  }
  if (centerLat === false || centerLng === false) {
    return { ok: false, error: "Map center must be a valid latitude and longitude." };
  }

  const canvasRotationRaw =
    body.canvasRotationDeg == null || body.canvasRotationDeg === ""
      ? 0
      : readFiniteNumber(body.canvasRotationDeg);
  if (canvasRotationRaw == null) {
    return { ok: false, error: "Canvas rotation must be a number of degrees." };
  }

  return {
    ok: true,
    data: {
      label,
      address,
      centerLat,
      centerLng,
      points,
      exclusions,
      elements,
      canvasRotationDeg: normalizeDegrees(canvasRotationRaw),
    },
  };
}

export function serializeYardPlan(record: YardPlanRecord): YardPlanPayload {
  const points = parseYardPoints(record.points_json) ?? [];
  const exclusions = parseYardExclusions(record.exclusions_json) ?? [];
  const elements = parseYardElements(record.elements_json) ?? [];
  const summary = computeExclusionSummary(points, exclusions);
  const canvasRotationDeg = normalizeDegrees(
    typeof record.canvas_rotation_deg === "number"
      ? record.canvas_rotation_deg
      : Number(record.canvas_rotation_deg ?? 0),
  );
  return {
    id: record.id,
    label: record.label,
    address: record.address,
    centerLat: record.center_lat,
    centerLng: record.center_lng,
    points,
    exclusions,
    elements,
    canvasRotationDeg,
    areaSqFt: record.area_sq_ft,
    perimeterFt: record.perimeter_ft,
    excludedSqFt: summary.excludedSqFt,
    usableSqFt: summary.usableSqFt,
    updatedAt: record.updated_at.toISOString(),
  };
}

export function plannedSpaceSqFt(elements: YardElement[]): number {
  return elements.reduce(
    (sum, element) => sum + element.widthFt * element.lengthFt,
    0,
  );
}

export function elementFootprint(element: YardElement): {
  widthFt: number;
  lengthFt: number;
} {
  return { widthFt: element.widthFt, lengthFt: element.lengthFt };
}

export function readCanvasRotationDeg(value: unknown): number {
  if (value == null || value === "") {
    return 0;
  }
  const numeric = typeof value === "number" ? value : Number(value);
  return normalizeDegrees(numeric);
}
