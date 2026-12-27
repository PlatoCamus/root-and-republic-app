import { query } from "./db";
import { getForagingCard } from "./foraging";

export type FieldNoteRecord = {
  id: string;
  user_id: string;
  plant_slug: string;
  spot: string;
  landmark: string | null;
  harvest_date: Date | string | null;
  created_at: Date;
};

export type FieldNotePayload = {
  id: string;
  plantSlug: string;
  spot: string;
  landmark: string | null;
  harvestDate: string | null;
  createdAt: string;
};

function asDateString(value: Date | string | null): string | null {
  if (!value) {
    return null;
  }
  if (typeof value === "string") {
    return value.slice(0, 10);
  }
  return value.toISOString().slice(0, 10);
}

export function serializeFieldNote(record: FieldNoteRecord): FieldNotePayload {
  return {
    id: record.id,
    plantSlug: record.plant_slug,
    spot: record.spot,
    landmark: record.landmark,
    harvestDate: asDateString(record.harvest_date),
    createdAt: record.created_at.toISOString(),
  };
}

export function validateFieldNoteInput(body: unknown):
  | {
      ok: true;
      data: {
        plantSlug: string;
        spot: string;
        landmark: string | null;
        harvestDate: string | null;
      };
    }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Invalid field note." };
  }
  const record = body as Record<string, unknown>;
  const plantSlug =
    typeof record.plantSlug === "string" ? record.plantSlug.trim() : "";
  if (!getForagingCard(plantSlug)) {
    return { ok: false, error: "Unknown foraging plant." };
  }
  const spot = typeof record.spot === "string" ? record.spot.trim() : "";
  if (!spot) {
    return { ok: false, error: "Add a spot, landmark, or harvest note." };
  }
  if (spot.length > 280) {
    return { ok: false, error: "That note is too long." };
  }
  const landmark =
    typeof record.landmark === "string" && record.landmark.trim()
      ? record.landmark.trim().slice(0, 160)
      : null;
  const harvestDate =
    typeof record.harvestDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.harvestDate)
      ? record.harvestDate
      : null;
  return { ok: true, data: { plantSlug, spot, landmark, harvestDate } };
}

export async function listFieldNotes(
  userId: string,
  plantSlug: string,
): Promise<FieldNotePayload[]> {
  const result = await query<FieldNoteRecord>(
    `SELECT id, user_id, plant_slug, spot, landmark, harvest_date, created_at
     FROM foraging_field_notes
     WHERE user_id = $1 AND plant_slug = $2
     ORDER BY created_at DESC`,
    [userId, plantSlug],
  );
  return result.rows.map(serializeFieldNote);
}

export async function addFieldNote(
  userId: string,
  input: {
    plantSlug: string;
    spot: string;
    landmark: string | null;
    harvestDate: string | null;
  },
): Promise<FieldNotePayload> {
  const result = await query<FieldNoteRecord>(
    `INSERT INTO foraging_field_notes (
        user_id, plant_slug, spot, landmark, harvest_date
     ) VALUES ($1, $2, $3, $4, $5)
     RETURNING id, user_id, plant_slug, spot, landmark, harvest_date, created_at`,
    [userId, input.plantSlug, input.spot, input.landmark, input.harvestDate],
  );
  return serializeFieldNote(result.rows[0]);
}

export async function deleteFieldNote(
  userId: string,
  noteId: string,
): Promise<boolean> {
  const result = await query(
    `DELETE FROM foraging_field_notes
     WHERE user_id = $1 AND id = $2`,
    [userId, noteId],
  );
  return (result.rowCount ?? 0) > 0;
}
