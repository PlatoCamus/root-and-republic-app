-- GPS pins for foraging field notes.
-- Strictly additive and non-destructive: ALTER TABLE ... ADD COLUMN IF NOT EXISTS only.
-- Does not delete, wipe, or rewrite users, sessions, yards, notes, planned crops, or shopping lists.
-- The live notes table is foraging_field_notes (created in 007).

ALTER TABLE foraging_field_notes
  ADD COLUMN IF NOT EXISTS location_label TEXT,
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS accuracy_meters DOUBLE PRECISION;

CREATE INDEX IF NOT EXISTS foraging_field_notes_user_pinned_idx
  ON foraging_field_notes (user_id, created_at DESC)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
