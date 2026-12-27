import { GEOCODE_USER_AGENT } from "./geocode";
import { haversineMeters, isValidLatLng, type LatLng } from "./yard-math";
import {
  fallbackHouseRectangle,
  polygonCentroidLatLng,
} from "./yard-estimator";

export const OVERPASS_URLS = [
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
] as const;

export const BUILDING_SEARCH_RADIUS_M = 40;
export const OVERPASS_TIMEOUT_MS = 12000;
export const MAX_FOOTPRINT_POINTS = 40;

export type BuildingFootprintResult = {
  found: boolean;
  source: "osm" | "fallback";
  points: LatLng[];
  center: LatLng;
};

type OverpassGeometryPoint = {
  lat?: number;
  lon?: number;
};

type OverpassElement = {
  type?: string;
  id?: number;
  geometry?: OverpassGeometryPoint[];
  tags?: Record<string, string>;
};

type OverpassPayload = {
  elements?: OverpassElement[];
};

export function parseLatLngParam(value: string | null): number | null {
  if (value == null || value.trim() === "") {
    return null;
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

export function overpassBuildingQuery(
  lat: number,
  lng: number,
  radiusM = BUILDING_SEARCH_RADIUS_M,
): string {
  return `[out:json][timeout:8];way["building"](around:${radiusM},${lat},${lng});out geom;`;
}

function closeRing(points: LatLng[]): LatLng[] {
  if (points.length < 2) {
    return points;
  }
  const first = points[0];
  const last = points[points.length - 1];
  if (first.lat === last.lat && first.lng === last.lng) {
    return points.slice(0, -1);
  }
  return points;
}

export function simplifyFootprint(
  points: LatLng[],
  maxPoints = MAX_FOOTPRINT_POINTS,
): LatLng[] {
  const ring = closeRing(points);
  if (ring.length <= maxPoints) {
    return ring;
  }
  const sampled: LatLng[] = [];
  const step = ring.length / maxPoints;
  for (let i = 0; i < maxPoints; i += 1) {
    sampled.push(ring[Math.min(ring.length - 1, Math.floor(i * step))]);
  }
  return sampled;
}

function geometryToPoints(geometry: OverpassGeometryPoint[] | undefined): LatLng[] {
  if (!Array.isArray(geometry)) {
    return [];
  }
  const points: LatLng[] = [];
  for (const node of geometry) {
    const lat = Number(node.lat);
    const lng = Number(node.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      continue;
    }
    points.push({ lat, lng });
  }
  return simplifyFootprint(points);
}

function pointInLatLngPolygon(point: LatLng, polygon: LatLng[]): boolean {
  if (polygon.length < 3) {
    return false;
  }
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    const intersects =
      a.lat > point.lat !== b.lat > point.lat &&
      point.lng <
        ((b.lng - a.lng) * (point.lat - a.lat)) / (b.lat - a.lat + 0) + a.lng;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

export function parseOverpassBuildings(
  payload: unknown,
  tap: LatLng,
): LatLng[] | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const elements = (payload as OverpassPayload).elements;
  if (!Array.isArray(elements) || elements.length === 0) {
    return null;
  }

  let best: { points: LatLng[]; score: number } | null = null;
  for (const element of elements) {
    if (element.type && element.type !== "way") {
      continue;
    }
    const points = geometryToPoints(element.geometry);
    if (points.length < 3) {
      continue;
    }
    const centroid = polygonCentroidLatLng(points);
    const containsTap = pointInLatLngPolygon(tap, points);
    const distance = haversineMeters(tap, centroid);
    if (!containsTap && distance > BUILDING_SEARCH_RADIUS_M + 8) {
      continue;
    }
    const score = containsTap ? distance * 0.15 : distance;
    if (!best || score < best.score) {
      best = { points, score };
    }
  }
  return best?.points ?? null;
}

export function fallbackFootprint(tap: LatLng): BuildingFootprintResult {
  return {
    found: false,
    source: "fallback",
    points: fallbackHouseRectangle(tap),
    center: tap,
  };
}

async function fetchOverpass(
  url: string,
  query: string,
  fetchImpl: typeof fetch,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OVERPASS_TIMEOUT_MS);
  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        "User-Agent": GEOCODE_USER_AGENT,
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Overpass ${response.status}`);
    }
    const payload = await response.json();
    if (!payload || typeof payload !== "object") {
      throw new Error("Overpass returned an unreadable response.");
    }
    return payload;
  } finally {
    clearTimeout(timer);
  }
}

export async function lookupBuildingFootprint(
  lat: number,
  lng: number,
  fetchImpl: typeof fetch = fetch,
): Promise<BuildingFootprintResult> {
  const tap = { lat, lng };
  if (!isValidLatLng(tap)) {
    return fallbackFootprint({ lat: 0, lng: 0 });
  }

  const query = overpassBuildingQuery(lat, lng);
  const lookups = OVERPASS_URLS.map(async (url) => {
    const payload = await fetchOverpass(url, query, fetchImpl);
    const points = parseOverpassBuildings(payload, tap);
    if (!points || points.length < 3) {
      throw new Error("No building footprint in Overpass response.");
    }
    return {
      found: true as const,
      source: "osm" as const,
      points,
      center: polygonCentroidLatLng(points),
    };
  });

  try {
    return await Promise.any(lookups);
  } catch {
    return fallbackFootprint(tap);
  }
}
