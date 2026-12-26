export type LatLng = {
  lat: number;
  lng: number;
};

export const EARTH_RADIUS_M = 6_371_008.8;
export const METERS_TO_FEET = 3.280839895013123;
export const SQ_FT_PER_ACRE = 43_560;

export function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function isValidLatLng(point: unknown): point is LatLng {
  if (!point || typeof point !== "object") {
    return false;
  }
  const value = point as { lat?: unknown; lng?: unknown };
  return (
    typeof value.lat === "number" &&
    typeof value.lng === "number" &&
    Number.isFinite(value.lat) &&
    Number.isFinite(value.lng) &&
    value.lat >= -90 &&
    value.lat <= 90 &&
    value.lng >= -180 &&
    value.lng <= 180
  );
}

export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function distanceFeet(a: LatLng, b: LatLng): number {
  return haversineMeters(a, b) * METERS_TO_FEET;
}

export function edgeLengthsFeet(points: LatLng[]): number[] {
  if (points.length < 2) {
    return [];
  }

  const lengths: number[] = [];
  const lastIndex = points.length >= 3 ? points.length : points.length - 1;
  for (let i = 0; i < lastIndex; i += 1) {
    const next = points[(i + 1) % points.length];
    lengths.push(distanceFeet(points[i], next));
  }
  return lengths;
}

export function perimeterFeet(points: LatLng[]): number {
  return edgeLengthsFeet(points).reduce((sum, length) => sum + length, 0);
}

function centroid(points: LatLng[]): LatLng {
  const total = points.reduce(
    (sum, point) => ({
      lat: sum.lat + point.lat,
      lng: sum.lng + point.lng,
    }),
    { lat: 0, lng: 0 },
  );
  return {
    lat: total.lat / points.length,
    lng: total.lng / points.length,
  };
}

export function polygonAreaSqFeet(points: LatLng[]): number {
  if (points.length < 3) {
    return 0;
  }

  const origin = centroid(points);
  const metersPerDegLat = toRadians(1) * EARTH_RADIUS_M;
  const metersPerDegLng = metersPerDegLat * Math.cos(toRadians(origin.lat));
  const projected = points.map((point) => ({
    x: (point.lng - origin.lng) * metersPerDegLng,
    y: (point.lat - origin.lat) * metersPerDegLat,
  }));

  let twiceArea = 0;
  for (let i = 0; i < projected.length; i += 1) {
    const current = projected[i];
    const next = projected[(i + 1) % projected.length];
    twiceArea += current.x * next.y - next.x * current.y;
  }

  const squareMeters = Math.abs(twiceArea) / 2;
  return squareMeters * METERS_TO_FEET * METERS_TO_FEET;
}

export function sqFeetToAcres(squareFeet: number): number {
  return squareFeet / SQ_FT_PER_ACRE;
}

export function formatFeet(feet: number): string {
  if (!Number.isFinite(feet) || feet <= 0) {
    return "0 ft";
  }
  if (feet >= 100) {
    return `${Math.round(feet).toLocaleString("en-US")} ft`;
  }
  return `${feet.toFixed(1)} ft`;
}

export function formatArea(squareFeet: number): string {
  const acres = sqFeetToAcres(squareFeet);
  const roundedSqFt = Math.round(squareFeet);
  return `${roundedSqFt.toLocaleString("en-US")} sq ft · ${acres.toFixed(2)} acres`;
}

export function measureYard(points: LatLng[]) {
  const edgesFeet = edgeLengthsFeet(points);
  const perimeterFt = perimeterFeet(points);
  const areaSqFt = polygonAreaSqFeet(points);
  return {
    edgesFeet,
    perimeterFt,
    areaSqFt,
    areaAcres: sqFeetToAcres(areaSqFt),
    areaLabel: formatArea(areaSqFt),
    perimeterLabel: formatFeet(perimeterFt),
  };
}

export function offsetFeet(
  origin: LatLng,
  northFeet: number,
  eastFeet: number,
): LatLng {
  const northMeters = northFeet / METERS_TO_FEET;
  const eastMeters = eastFeet / METERS_TO_FEET;
  const metersPerDegLat = toRadians(1) * EARTH_RADIUS_M;
  const metersPerDegLng =
    metersPerDegLat * Math.cos(toRadians(origin.lat)) || metersPerDegLat;
  return {
    lat: origin.lat + northMeters / metersPerDegLat,
    lng: origin.lng + eastMeters / metersPerDegLng,
  };
}

export type LocalPoint = {
  x: number;
  y: number;
};

export type ExclusionLike = {
  points: LatLng[];
};

export type ExclusionSummary = {
  totalLotSqFt: number;
  excludedSqFt: number;
  usableSqFt: number;
  totalLotAcres: number;
  excludedAcres: number;
  usableAcres: number;
};

export type ProjectedExclusion<T extends ExclusionLike = ExclusionLike> = T & {
  localPoints: LocalPoint[];
};

export type LocalFeetProjection<T extends ExclusionLike = ExclusionLike> = {
  origin: LatLng;
  widthFt: number;
  heightFt: number;
  outer: LocalPoint[];
  exclusions: Array<ProjectedExclusion<T>>;
};

function validExclusionPolygons(exclusions: ExclusionLike[]): ExclusionLike[] {
  return exclusions.filter((zone) => Array.isArray(zone.points) && zone.points.length >= 3);
}

export function computeExclusionSummary(
  outerPoints: LatLng[],
  exclusions: ExclusionLike[],
): ExclusionSummary {
  const totalLotSqFt = polygonAreaSqFeet(outerPoints);
  const excludedSqFt = validExclusionPolygons(exclusions).reduce(
    (sum, zone) => sum + polygonAreaSqFeet(zone.points),
    0,
  );
  const usableSqFt = Math.max(0, totalLotSqFt - excludedSqFt);
  return {
    totalLotSqFt,
    excludedSqFt,
    usableSqFt,
    totalLotAcres: sqFeetToAcres(totalLotSqFt),
    excludedAcres: sqFeetToAcres(excludedSqFt),
    usableAcres: sqFeetToAcres(usableSqFt),
  };
}

function collectProjectionPoints(
  outerPoints: LatLng[],
  exclusions: ExclusionLike[],
): LatLng[] {
  const points = [...outerPoints];
  for (const zone of exclusions) {
    if (Array.isArray(zone.points)) {
      points.push(...zone.points);
    }
  }
  return points;
}

export function projectLatLngToLocalFeet(
  point: LatLng,
  origin: LatLng,
  referenceLat: number,
): LocalPoint {
  const metersPerDegLat = toRadians(1) * EARTH_RADIUS_M;
  const metersPerDegLng =
    metersPerDegLat * Math.cos(toRadians(referenceLat)) || metersPerDegLat;
  return {
    x: (point.lng - origin.lng) * metersPerDegLng * METERS_TO_FEET,
    y: (point.lat - origin.lat) * metersPerDegLat * METERS_TO_FEET,
  };
}

export function projectPolygonsToLocalFeet<T extends ExclusionLike>(
  outerPoints: LatLng[],
  exclusions: T[] = [],
): LocalFeetProjection<T> {
  const allPoints = collectProjectionPoints(outerPoints, exclusions);
  if (allPoints.length === 0) {
    return {
      origin: { lat: 0, lng: 0 },
      widthFt: 0,
      heightFt: 0,
      outer: [],
      exclusions: exclusions.map((zone) => ({ ...zone, localPoints: [] })),
    };
  }

  const minLat = Math.min(...allPoints.map((point) => point.lat));
  const minLng = Math.min(...allPoints.map((point) => point.lng));
  const maxLat = Math.max(...allPoints.map((point) => point.lat));
  const maxLng = Math.max(...allPoints.map((point) => point.lng));
  const origin = { lat: minLat, lng: minLng };
  const referenceLat = (minLat + maxLat) / 2;

  const outer = outerPoints.map((point) =>
    projectLatLngToLocalFeet(point, origin, referenceLat),
  );
  const projectedExclusions = exclusions.map((zone) => ({
    ...zone,
    localPoints: zone.points.map((point) =>
      projectLatLngToLocalFeet(point, origin, referenceLat),
    ),
  }));

  const southwest = projectLatLngToLocalFeet(origin, origin, referenceLat);
  const northeast = projectLatLngToLocalFeet(
    { lat: maxLat, lng: maxLng },
    origin,
    referenceLat,
  );

  return {
    origin,
    widthFt: Math.max(0, northeast.x - southwest.x),
    heightFt: Math.max(0, northeast.y - southwest.y),
    outer,
    exclusions: projectedExclusions,
  };
}

export function localDistanceFeet(a: LocalPoint, b: LocalPoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function localPolygonCentroid(points: LocalPoint[]): LocalPoint {
  if (points.length === 0) {
    return { x: 0, y: 0 };
  }
  const total = points.reduce(
    (sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }),
    { x: 0, y: 0 },
  );
  return {
    x: total.x / points.length,
    y: total.y / points.length,
  };
}

export function formatSqFt(squareFeet: number): string {
  const rounded = Math.max(0, Math.round(squareFeet));
  return `${rounded.toLocaleString("en-US")} sq ft`;
}
