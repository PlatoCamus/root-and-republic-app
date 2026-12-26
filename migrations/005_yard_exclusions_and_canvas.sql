-- Exclusion zones and yard canvas elements for the planner.
-- Idempotent and non-destructive: adds JSONB columns without touching
-- users, profiles, or existing yard_plans rows.

ALTER TABLE yard_plans
  ADD COLUMN IF NOT EXISTS exclusions_json JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE yard_plans
  ADD COLUMN IF NOT EXISTS elements_json JSONB NOT NULL DEFAULT '[]'::jsonb;
