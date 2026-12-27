import {
  offsetFeet,
  polygonAreaSqFeet,
  SQ_FT_PER_ACRE,
  type LatLng,
} from "./yard-math";

export const HOUSE_FALLBACK_WIDTH_FT = 40;
export const HOUSE_FALLBACK_DEPTH_FT = 30;
export const DEFAULT_LOT_ACRES = 0.25;
export const LOT_ASPECT = 1.25;

export const LOT_PRESETS = [
  { id: "eighth", label: "1/8 ac", acres: 0.125 },
  { id: "quarter", label: "1/4 ac", acres: 0.25 },
  { id: "half", label: "1/2 ac", acres: 0.5 },
  { id: "acre", label: "1 ac", acres: 1 },
] as const;

export type LotPresetId = (typeof LOT_PRESETS)[number]["id"];

export const EXCLUSION_BOX_PRESETS = {
  driveway: { label: "Driveway", widthFt: 12, depthFt: 24 },
  deck: { label: "Deck / Patio", widthFt: 12, depthFt: 10 },
  shed: { label: "Shed", widthFt: 8, depthFt: 10 },
} as const;

export function lotDimensionsFt(
  acres: number,
  aspect = LOT_ASPECT,
): { widthFt: number; depthFt: number; sqFt: number } {
  const sqFt = Math.max(0, acres) * SQ_FT_PER_ACRE;
  const safeAspect = aspect > 0 ? aspect : 1;
  const depthFt = Math.sqrt(sqFt / safeAspect);
  const widthFt = depthFt * safeAspect;
  return { widthFt, depthFt, sqFt };
}

export function rectangleAround(
  center: LatLng,
  widthFt: number,
  depthFt: number,
): LatLng[] {
  const halfW = widthFt / 2;
  const halfD = depthFt / 2;
  return [
    offsetFeet(center, -halfD, -halfW),
    offsetFeet(center, -halfD, halfW),
    offsetFeet(center, halfD, halfW),
    offsetFeet(center, halfD, -halfW),
  ];
}

export function lotBoxAround(
  center: LatLng,
  acres: number,
  aspect = LOT_ASPECT,
): LatLng[] {
  const { widthFt, depthFt } = lotDimensionsFt(acres, aspect);
  return rectangleAround(center, widthFt, depthFt);
}

export function fallbackHouseRectangle(center: LatLng): LatLng[] {
  return rectangleAround(
    center,
    HOUSE_FALLBACK_WIDTH_FT,
    HOUSE_FALLBACK_DEPTH_FT,
  );
}

export function polygonCentroidLatLng(points: LatLng[]): LatLng {
  if (points.length === 0) {
    return { lat: 0, lng: 0 };
  }
  const total = points.reduce(
    (sum, point) => ({ lat: sum.lat + point.lat, lng: sum.lng + point.lng }),
    { lat: 0, lng: 0 },
  );
  return {
    lat: total.lat / points.length,
    lng: total.lng / points.length,
  };
}

export function midpoint(a: LatLng, b: LatLng): LatLng {
  return {
    lat: (a.lat + b.lat) / 2,
    lng: (a.lng + b.lng) / 2,
  };
}

export function lotMidpoints(points: LatLng[]): LatLng[] {
  if (points.length < 2) {
    return [];
  }
  return points.map((point, index) =>
    midpoint(point, points[(index + 1) % points.length]),
  );
}

export function moveLotCorner(
  points: LatLng[],
  index: number,
  next: LatLng,
): LatLng[] {
  return points.map((point, pointIndex) => (pointIndex === index ? next : point));
}

export function moveLotEdge(
  points: LatLng[],
  edgeIndex: number,
  nextMid: LatLng,
): LatLng[] {
  if (points.length < 2) {
    return points;
  }
  const startIndex = edgeIndex % points.length;
  const endIndex = (startIndex + 1) % points.length;
  const currentMid = midpoint(points[startIndex], points[endIndex]);
  const dLat = nextMid.lat - currentMid.lat;
  const dLng = nextMid.lng - currentMid.lng;
  return points.map((point, index) => {
    if (index === startIndex || index === endIndex) {
      return { lat: point.lat + dLat, lng: point.lng + dLng };
    }
    return point;
  });
}

export function estimatedLotSqFt(points: LatLng[]): number {
  return polygonAreaSqFeet(points);
}

export function exclusionBoxAround(
  center: LatLng,
  kind: keyof typeof EXCLUSION_BOX_PRESETS,
  offsetEastFt = 0,
  offsetNorthFt = 0,
): LatLng[] {
  const preset = EXCLUSION_BOX_PRESETS[kind];
  const origin = offsetFeet(center, offsetNorthFt, offsetEastFt);
  return rectangleAround(origin, preset.widthFt, preset.depthFt);
}
