-- Foraging field notes, planned grow-card crops, and frost-date overrides.
-- Strictly additive and non-destructive: CREATE TABLE IF NOT EXISTS only.
-- Does not delete, wipe, or rewrite users, sessions, yards, blocks, or shopping lists.

CREATE TABLE IF NOT EXISTS foraging_field_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plant_slug TEXT NOT NULL,
  spot TEXT NOT NULL,
  landmark TEXT,
  harvest_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT foraging_field_notes_spot_present CHECK (char_length(trim(spot)) > 0)
);

CREATE INDEX IF NOT EXISTS foraging_field_notes_user_plant_idx
  ON foraging_field_notes (user_id, plant_slug, created_at DESC);

CREATE TABLE IF NOT EXISTS planned_crops (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, crop_slug)
);

CREATE TABLE IF NOT EXISTS planting_climate (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  usda_zone TEXT,
  last_spring_frost DATE,
  first_fall_frost DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
