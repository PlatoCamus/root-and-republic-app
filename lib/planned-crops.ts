import { query } from "./db";
import { getGrowCard, GROW_CARD_SLUGS } from "./farming";
import {
  applyClimateOverride,
  estimateClimate,
  isIsoDate,
  normalizeMonthDay,
  parseMonthDay,
  type ClimateEstimate,
  type ClimateOverride,
} from "./frost";

export type PlannedCropPayload = {
  cropSlug: string;
  createdAt: string;
};

export type ClimateRecord = {
  user_id: string;
  usda_zone: string | null;
  last_spring_frost: Date | string | null;
  first_fall_frost: Date | string | null;
};

function asMonthDay(value: Date | string | null): string | null {
  if (!value) {
    return null;
  }
  const raw = typeof value === "string" ? value : value.toISOString().slice(0, 10);
  return parseMonthDay(raw) ? normalizeMonthDay(raw) : null;
}

export function isGrowCardSlug(value: string): boolean {
  return GROW_CARD_SLUGS.includes(value) && Boolean(getGrowCard(value));
}

export async function listPlannedCrops(
  userId: string,
): Promise<PlannedCropPayload[]> {
  const result = await query<{ crop_slug: string; created_at: Date }>(
    `SELECT crop_slug, created_at
     FROM planned_crops
     WHERE user_id = $1
     ORDER BY created_at ASC`,
    [userId],
  );
  return result.rows.map((row) => ({
    cropSlug: row.crop_slug,
    createdAt: row.created_at.toISOString(),
  }));
}

export async function addPlannedCrop(
  userId: string,
  cropSlug: string,
): Promise<PlannedCropPayload[]> {
  return addPlannedCrops(userId, [cropSlug]);
}

export async function addPlannedCrops(
  userId: string,
  cropSlugs: string[],
): Promise<PlannedCropPayload[]> {
  const unique = [...new Set(cropSlugs.filter((slug) => isGrowCardSlug(slug)))];
  if (unique.length === 0) {
    return listPlannedCrops(userId);
  }
  await query(
    `INSERT INTO planned_crops (user_id, crop_slug)
     SELECT $1, slug
     FROM unnest($2::text[]) AS slug
     ON CONFLICT (user_id, crop_slug) DO NOTHING`,
    [userId, unique],
  );
  return listPlannedCrops(userId);
}

export function plannedCropSlugsFromBody(body: unknown): string[] {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return [];
  }
  const record = body as { cropSlug?: unknown; cropSlugs?: unknown };
  const listed = Array.isArray(record.cropSlugs)
    ? record.cropSlugs.map((value) => String(value ?? "").trim()).filter(Boolean)
    : [];
  const single =
    typeof record.cropSlug === "string" ? record.cropSlug.trim() : "";
  return [...new Set([...(single ? [single] : []), ...listed])];
}

export async function removePlannedCrop(
  userId: string,
  cropSlug: string,
): Promise<PlannedCropPayload[]> {
  await query(
    `DELETE FROM planned_crops
     WHERE user_id = $1 AND crop_slug = $2`,
    [userId, cropSlug],
  );
  return listPlannedCrops(userId);
}

export async function getClimateOverride(
  userId: string,
): Promise<ClimateOverride | null> {
  const result = await query<ClimateRecord>(
    `SELECT user_id, usda_zone, last_spring_frost, first_fall_frost
     FROM planting_climate
     WHERE user_id = $1`,
    [userId],
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    usdaZone: row.usda_zone,
    lastSpringFrost: asMonthDay(row.last_spring_frost),
    firstFallFrost: asMonthDay(row.first_fall_frost),
  };
}

export function validateClimatePayload(body: unknown):
  | { ok: true; data: ClimateOverride }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Invalid climate override." };
  }
  const record = body as Record<string, unknown>;
  const usdaZone =
    typeof record.usdaZone === "string" ? record.usdaZone.trim() : "";
  const lastSpringFrost =
    typeof record.lastSpringFrost === "string" ? record.lastSpringFrost.trim() : "";
  const firstFallFrost =
    typeof record.firstFallFrost === "string" ? record.firstFallFrost.trim() : "";

  if (usdaZone && !/^\d{1,2}[ab]$/i.test(usdaZone)) {
    return { ok: false, error: "Use a USDA zone such as 7b." };
  }
  if (lastSpringFrost && !parseMonthDay(lastSpringFrost) && !isIsoDate(lastSpringFrost)) {
    return { ok: false, error: "Last spring frost must be a date." };
  }
  if (firstFallFrost && !parseMonthDay(firstFallFrost) && !isIsoDate(firstFallFrost)) {
    return { ok: false, error: "First fall frost must be a date." };
  }

  return {
    ok: true,
    data: {
      usdaZone: usdaZone || null,
      lastSpringFrost: lastSpringFrost ? normalizeMonthDay(lastSpringFrost) : null,
      firstFallFrost: firstFallFrost ? normalizeMonthDay(firstFallFrost) : null,
    },
  };
}

export async function saveClimateOverride(
  userId: string,
  override: ClimateOverride,
): Promise<ClimateOverride> {
  const last = override.lastSpringFrost
    ? `2024-${normalizeMonthDay(override.lastSpringFrost)}`
    : null;
  const first = override.firstFallFrost
    ? `2024-${normalizeMonthDay(override.firstFallFrost)}`
    : null;
  await query(
    `INSERT INTO planting_climate (
        user_id, usda_zone, last_spring_frost, first_fall_frost, updated_at
     ) VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (user_id) DO UPDATE SET
        usda_zone = EXCLUDED.usda_zone,
        last_spring_frost = EXCLUDED.last_spring_frost,
        first_fall_frost = EXCLUDED.first_fall_frost,
        updated_at = now()`,
    [userId, override.usdaZone ?? null, last, first],
  );
  return override;
}

export function resolveClimate(input: {
  lat?: number | null;
  lng?: number | null;
  zip?: string | null;
  state?: string | null;
  city?: string | null;
  override?: ClimateOverride | null;
}): ClimateEstimate {
  return applyClimateOverride(estimateClimate(input), input.override);
}
