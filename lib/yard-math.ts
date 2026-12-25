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
