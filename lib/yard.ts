import { query } from "./db";
import { measureYard } from "./yard-math";
import type { YardPlanInput, YardPlanRecord } from "./yard-model";

export type {
  ElementKind,
  ElementRotation,
  ExclusionKind,
  YardElement,
  YardExclusion,
  YardPlanInput,
  YardPlanPayload,
  YardPlanRecord,
} from "./yard-model";

export {
  ELEMENT_KINDS,
  ELEMENT_PRESETS,
  EXCLUSION_KINDS,
  EXCLUSION_PRESETS,
  elementFootprint,
  parseYardElements,
  parseYardExclusions,
  parseYardPoints,
  plannedSpaceSqFt,
  readCanvasRotationDeg,
  serializeYardPlan,
  validateYardPayload,
} from "./yard-model";

const YARD_COLUMNS = `id, user_id, label, address, center_lat, center_lng,
            points_json, exclusions_json, elements_json, canvas_rotation_deg,
            area_sq_ft, perimeter_ft, updated_at`;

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

export async function deleteYardPlanByUserId(userId: string): Promise<boolean> {
  const result = await query(
    `DELETE FROM yard_plans
     WHERE user_id = $1`,
    [userId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function upsertYardPlan(
  userId: string,
  input: YardPlanInput,
): Promise<YardPlanRecord> {
  const measurements = measureYard(input.points);
  const result = await query<YardPlanRecord>(
    `INSERT INTO yard_plans (
        user_id, label, address, center_lat, center_lng,
        points_json, exclusions_json, elements_json, canvas_rotation_deg,
        area_sq_ft, perimeter_ft
     ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb, $9, $10, $11)
     ON CONFLICT (user_id) DO UPDATE SET
        label = EXCLUDED.label,
        address = EXCLUDED.address,
        center_lat = EXCLUDED.center_lat,
        center_lng = EXCLUDED.center_lng,
        points_json = EXCLUDED.points_json,
        exclusions_json = EXCLUDED.exclusions_json,
        elements_json = EXCLUDED.elements_json,
        canvas_rotation_deg = EXCLUDED.canvas_rotation_deg,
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
      JSON.stringify(input.exclusions),
      JSON.stringify(input.elements),
      input.canvasRotationDeg,
      measurements.areaSqFt,
      measurements.perimeterFt,
    ],
  );
  return result.rows[0];
}
