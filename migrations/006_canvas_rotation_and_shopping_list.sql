-- Free canvas rotation plus a cumulative Apothecary shopping list.
-- Additive and non-destructive: does not delete or rewrite users, profiles,
-- or existing yard_plans rows. Existing layouts keep rotation 0 and legacy
-- 0/90 element angles until the owner saves again.

ALTER TABLE yard_plans
  ADD COLUMN IF NOT EXISTS canvas_rotation_deg DOUBLE PRECISION NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS apothecary_shopping_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_slug TEXT NOT NULL,
  recipe_title TEXT NOT NULL,
  family_size INTEGER NOT NULL,
  months INTEGER NOT NULL,
  items_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS apothecary_shopping_entries_user_id_idx
  ON apothecary_shopping_entries (user_id, created_at);

CREATE TABLE IF NOT EXISTS apothecary_shopping_checks (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  checked_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
