-- General contact + marketing profile fields.
-- Idempotent: safe to re-run against existing user_profiles rows.

ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS phone_number TEXT,
  ADD COLUMN IF NOT EXISTS street_address TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS email_marketing_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS sms_marketing_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS sms_opt_in_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS email_opt_in_at TIMESTAMPTZ;

ALTER TABLE user_profiles
  ALTER COLUMN zip_code DROP NOT NULL,
  ALTER COLUMN property_type DROP NOT NULL,
  ALTER COLUMN household_size DROP NOT NULL,
  ALTER COLUMN experience_level DROP NOT NULL,
  ALTER COLUMN primary_focus DROP NOT NULL;

ALTER TABLE user_profiles
  DROP CONSTRAINT IF EXISTS user_profiles_property_type_check,
  DROP CONSTRAINT IF EXISTS user_profiles_household_size_check,
  DROP CONSTRAINT IF EXISTS user_profiles_experience_level_check,
  DROP CONSTRAINT IF EXISTS user_profiles_primary_focus_check;

-- ZIP remains optional; keep a format check that still allows NULL.
ALTER TABLE user_profiles
  DROP CONSTRAINT IF EXISTS user_profiles_zip_code_format;

ALTER TABLE user_profiles
  ADD CONSTRAINT user_profiles_zip_code_format CHECK (
    zip_code IS NULL OR zip_code ~ '^[0-9]{5}$'
  );

UPDATE user_profiles
SET
  email_marketing_opt_in = TRUE,
  email_opt_in_at = COALESCE(email_opt_in_at, updated_at, now())
WHERE marketing_opt_in IS TRUE
  AND email_marketing_opt_in IS NOT TRUE;
