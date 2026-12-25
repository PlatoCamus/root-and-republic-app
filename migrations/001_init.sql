CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT users_email_lowercase CHECK (email = lower(email))
);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  zip_code TEXT NOT NULL,
  property_type TEXT NOT NULL,
  lot_size TEXT,
  household_size INTEGER NOT NULL,
  primary_focus TEXT[] NOT NULL DEFAULT '{}',
  experience_level TEXT NOT NULL,
  marketing_opt_in BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_profiles_full_name_present CHECK (char_length(trim(full_name)) > 0),
  CONSTRAINT user_profiles_zip_code_format CHECK (zip_code ~ '^[0-9]{5}$'),
  CONSTRAINT user_profiles_property_type_check CHECK (
    property_type IN ('Apartment', 'Suburban Yard', 'Rural', 'Acreage')
  ),
  CONSTRAINT user_profiles_household_size_check CHECK (household_size >= 1),
  CONSTRAINT user_profiles_experience_level_check CHECK (
    experience_level IN ('Beginner', 'Intermediate', 'Experienced')
  ),
  CONSTRAINT user_profiles_primary_focus_check CHECK (
    primary_focus <@ ARRAY['Yard Planner', 'Apothecary', 'DIY Builds', 'Survival']::TEXT[]
  )
);

CREATE INDEX IF NOT EXISTS users_email_idx ON users (email);
