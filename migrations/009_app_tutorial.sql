-- First-open app tutorial timestamp.
-- Strictly additive and non-destructive: ALTER TABLE ... ADD COLUMN IF NOT EXISTS only.
-- Does not delete, wipe, or rewrite users, sessions, yards, notes, planned crops, or shopping lists.
-- Existing profiles keep tutorial_seen_at NULL so the Quick Tour can open once on the next /home visit.

ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS tutorial_seen_at TIMESTAMPTZ;
