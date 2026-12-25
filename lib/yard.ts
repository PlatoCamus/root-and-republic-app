import { query } from "./db";
import {
  isValidLatLng,
  measureYard,
  type LatLng,
} from "./yard-math";

export type YardPlanRecord = {
  id: string;
  user_id: string;
  label: string | null;
  address: string | null;
  center_lat: number | null;
  center_lng: number | null;
  points_json: unknown;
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
};

export type YardPlanPayload = {
  id: string;
  label: string | null;
  address: string | null;
  centerLat: number | null;
  centerLng: number | null;
  points: LatLng[];
  areaSqFt: number | null;
  perimeterFt: number | null;
  updatedAt: string;
};

const YARD_COLUMNS = `id, user_id, label, address, center_lat, center_lng,
            points_json, area_sq_ft, perimeter_ft, updated_at`;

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
  if (points.length > 40) {
    return { ok: false, error: "Use 40 corners or fewer for this yard outline." };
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

  return {
    ok: true,
    data: {
      label,
      address,
      centerLat,
      centerLng,
      points,
    },
  };
}

export function serializeYardPlan(record: YardPlanRecord): YardPlanPayload {
  const points = parseYardPoints(record.points_json) ?? [];
  return {
    id: record.id,
    label: record.label,
    address: record.address,
    centerLat: record.center_lat,
    centerLng: record.center_lng,
    points,
    areaSqFt: record.area_sq_ft,
    perimeterFt: record.perimeter_ft,
    updatedAt: record.updated_at.toISOString(),
  };
}

export async function getYardPlanByUserId(
  userId: string,
): Promise<YardPlanRecord | null> {
  const result = await query<YardPlanRecord>(
    `SELECT ${YARD_COLUMNS}
     FROM yard_plans
     WHERE user_id = $1`,
    [userId],
  );
  return result.rows[0] ?? null;
}

export async function upsertYardPlan(
  userId: string,
  input: YardPlanInput,
): Promise<YardPlanRecord> {
  const measurements = measureYard(input.points);
  const result = await query<YardPlanRecord>(
    `INSERT INTO yard_plans (
        user_id, label, address, center_lat, center_lng,
        points_json, area_sq_ft, perimeter_ft
     ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)
     ON CONFLICT (user_id) DO UPDATE SET
        label = EXCLUDED.label,
        address = EXCLUDED.address,
        center_lat = EXCLUDED.center_lat,
        center_lng = EXCLUDED.center_lng,
        points_json = EXCLUDED.points_json,
        area_sq_ft = EXCLUDED.area_sq_ft,
        perimeter_ft = EXCLUDED.perimeter_ft,
        updated_at = now()
     RETURNING ${YARD_COLUMNS}`,
    [
      userId,
      input.label,
      input.address,
      input.centerLat,
      input.centerLng,
      JSON.stringify(input.points),
      measurements.areaSqFt,
      measurements.perimeterFt,
    ],
  );
  return result.rows[0];
}
