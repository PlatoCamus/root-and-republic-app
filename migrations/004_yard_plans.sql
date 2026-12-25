-- Single saved yard per user for the V0 Quick Start Yard Planner.
-- Idempotent and non-destructive: creates yard_plans without touching users or profiles.

CREATE TABLE IF NOT EXISTS yard_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label TEXT,
  address TEXT,
  center_lat DOUBLE PRECISION,
  center_lng DOUBLE PRECISION,
  points_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  area_sq_ft DOUBLE PRECISION,
  perimeter_ft DOUBLE PRECISION,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT yard_plans_user_id_unique UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS yard_plans_user_id_idx ON yard_plans (user_id);
