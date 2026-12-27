import { query } from "./db";
import { getForagingCard } from "./foraging";

export type FieldNoteRecord = {
  id: string;
  user_id: string;
  plant_slug: string;
  spot: string;
  landmark: string | null;
  harvest_date: Date | string | null;
  location_label: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  accuracy_meters: number | string | null;
  created_at: Date;
};

export type FieldNotePayload = {
  id: string;
  plantSlug: string;
  spot: string;
  landmark: string | null;
  harvestDate: string | null;
  locationLabel: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  createdAt: string;
};

export type SavedSpotPayload = FieldNotePayload & {
  plantName: string;
};

export type FieldNoteInput = {
  plantSlug: string;
  spot: string;
  landmark: string | null;
  harvestDate: string | null;
  locationLabel: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
};

const NOTE_COLUMNS = `id, user_id, plant_slug, spot, landmark, harvest_date,
  location_label, latitude, longitude, accuracy_meters, created_at`;

function asDateString(value: Date | string | null): string | null {
  if (!value) {
    return null;
  }
  if (typeof value === "string") {
    return value.slice(0, 10);
  }
  return value.toISOString().slice(0, 10);
}

function asFiniteNumber(value: number | string | null | undefined): number | null {
  if (value == null || value === "") {
    return null;
  }
  const numeric = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function readOptionalNumber(value: unknown): number | null | false {
  if (value == null || value === "") {
    return null;
  }
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return false;
  }
  return numeric;
}

export function isValidLatitude(value: number): boolean {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: number): boolean {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

export function serializeFieldNote(record: FieldNoteRecord): FieldNotePayload {
  return {
    id: record.id,
    plantSlug: record.plant_slug,
    spot: record.spot,
    landmark: record.landmark,
    harvestDate: asDateString(record.harvest_date),
    locationLabel: record.location_label,
    latitude: asFiniteNumber(record.latitude),
    longitude: asFiniteNumber(record.longitude),
    accuracyMeters: asFiniteNumber(record.accuracy_meters),
    createdAt:
      record.created_at instanceof Date
        ? record.created_at.toISOString()
        : new Date(record.created_at).toISOString(),
  };
}

export function validateFieldNoteInput(body: unknown):
  | { ok: true; data: FieldNoteInput }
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

  const rawLocationLabel =
    typeof record.locationLabel === "string" ? record.locationLabel.trim() : "";
  if (rawLocationLabel.length > 80) {
    return { ok: false, error: "Spot name must be 80 characters or fewer." };
  }
  const locationLabel = rawLocationLabel || null;

  const latitude = readOptionalNumber(record.latitude);
  const longitude = readOptionalNumber(record.longitude);
  const accuracyMeters = readOptionalNumber(record.accuracyMeters);

  if (latitude === false) {
    return { ok: false, error: "Latitude must be a number." };
  }
  if (longitude === false) {
    return { ok: false, error: "Longitude must be a number." };
  }
  if (accuracyMeters === false) {
    return { ok: false, error: "GPS accuracy must be a number." };
  }

  const hasLatitude = latitude != null;
  const hasLongitude = longitude != null;
  if (hasLatitude !== hasLongitude) {
    return {
      ok: false,
      error: "Latitude and longitude must both be provided.",
    };
  }
  if (hasLatitude && latitude != null && !isValidLatitude(latitude)) {
    return { ok: false, error: "Latitude must be between -90 and 90." };
  }
  if (hasLongitude && longitude != null && !isValidLongitude(longitude)) {
    return { ok: false, error: "Longitude must be between -180 and 180." };
  }
  if (accuracyMeters != null && accuracyMeters < 0) {
    return { ok: false, error: "GPS accuracy must be zero or greater." };
  }
  if (accuracyMeters != null && !hasLatitude) {
    return {
      ok: false,
      error: "GPS accuracy requires latitude and longitude.",
    };
  }

  let spot = typeof record.spot === "string" ? record.spot.trim() : "";
  if (!spot && locationLabel) {
    spot = locationLabel;
  }
  if (!spot && hasLatitude) {
    spot = "Pinned foraging spot";
  }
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

  return {
    ok: true,
    data: {
      plantSlug,
      spot,
      landmark,
      harvestDate,
      locationLabel,
      latitude: hasLatitude ? latitude : null,
      longitude: hasLongitude ? longitude : null,
      accuracyMeters: hasLatitude ? accuracyMeters : null,
    },
  };
}

export async function listFieldNotes(
  userId: string,
  plantSlug: string,
): Promise<FieldNotePayload[]> {
  const result = await query<FieldNoteRecord>(
    `SELECT ${NOTE_COLUMNS}
     FROM foraging_field_notes
     WHERE user_id = $1 AND plant_slug = $2
     ORDER BY created_at DESC`,
    [userId, plantSlug],
  );
  return result.rows.map(serializeFieldNote);
}

export async function listPinnedSpots(
  userId: string,
): Promise<SavedSpotPayload[]> {
  const result = await query<FieldNoteRecord>(
    `SELECT ${NOTE_COLUMNS}
     FROM foraging_field_notes
     WHERE user_id = $1
       AND latitude IS NOT NULL
       AND longitude IS NOT NULL
     ORDER BY created_at DESC`,
    [userId],
  );
  return result.rows.map((row) => {
    const note = serializeFieldNote(row);
    return {
      ...note,
      plantName: getForagingCard(note.plantSlug)?.commonName ?? note.plantSlug,
    };
  });
}

export async function addFieldNote(
  userId: string,
  input: {
    plantSlug: string;
    spot: string;
    landmark?: string | null;
    harvestDate?: string | null;
    locationLabel?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    accuracyMeters?: number | null;
  },
): Promise<FieldNotePayload> {
  const result = await query<FieldNoteRecord>(
    `INSERT INTO foraging_field_notes (
        user_id, plant_slug, spot, landmark, harvest_date,
        location_label, latitude, longitude, accuracy_meters
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${NOTE_COLUMNS}`,
    [
      userId,
      input.plantSlug,
      input.spot,
      input.landmark ?? null,
      input.harvestDate ?? null,
      input.locationLabel ?? null,
      input.latitude ?? null,
      input.longitude ?? null,
      input.accuracyMeters ?? null,
    ],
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
