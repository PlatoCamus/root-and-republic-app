import type { ExperienceLevel, FocusTag, PropertyType } from "./constants";
import { query } from "./db";
import type { ProfileInput } from "./validation";

export type UserRecord = {
  id: string;
  email: string;
  password_hash: string;
};

export type ProfileRecord = {
  user_id: string;
  full_name: string;
  zip_code: string;
  property_type: PropertyType;
  lot_size: string | null;
  household_size: number;
  primary_focus: FocusTag[];
  experience_level: ExperienceLevel;
  marketing_opt_in: boolean;
  created_at: Date;
  updated_at: Date;
};

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const result = await query<UserRecord>(
    "SELECT id, email, password_hash FROM users WHERE email = $1",
    [email],
  );
  return result.rows[0] ?? null;
}

export async function findUserById(
  id: string,
): Promise<{ id: string; email: string } | null> {
  const result = await query<{ id: string; email: string }>(
    "SELECT id, email FROM users WHERE id = $1",
    [id],
  );
  return result.rows[0] ?? null;
}

export async function createUser(
  email: string,
  passwordHash: string,
): Promise<{ id: string; email: string }> {
  const result = await query<{ id: string; email: string }>(
    `INSERT INTO users (email, password_hash)
     VALUES ($1, $2)
     RETURNING id, email`,
    [email, passwordHash],
  );
  return result.rows[0];
}

export async function getProfileByUserId(
  userId: string,
): Promise<ProfileRecord | null> {
  const result = await query<ProfileRecord>(
    `SELECT user_id, full_name, zip_code, property_type, lot_size, household_size,
            primary_focus, experience_level, marketing_opt_in, created_at, updated_at
     FROM user_profiles
     WHERE user_id = $1`,
    [userId],
  );
  return result.rows[0] ?? null;
}

export async function upsertProfile(
  userId: string,
  profile: ProfileInput,
): Promise<ProfileRecord> {
  const result = await query<ProfileRecord>(
    `INSERT INTO user_profiles (
        user_id, full_name, zip_code, property_type, lot_size, household_size,
        primary_focus, experience_level, marketing_opt_in
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (user_id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        zip_code = EXCLUDED.zip_code,
        property_type = EXCLUDED.property_type,
        lot_size = EXCLUDED.lot_size,
        household_size = EXCLUDED.household_size,
        primary_focus = EXCLUDED.primary_focus,
        experience_level = EXCLUDED.experience_level,
        marketing_opt_in = EXCLUDED.marketing_opt_in,
        updated_at = now()
     RETURNING user_id, full_name, zip_code, property_type, lot_size, household_size,
               primary_focus, experience_level, marketing_opt_in, created_at, updated_at`,
    [
      userId,
      profile.fullName,
      profile.zipCode,
      profile.propertyType,
      profile.lotSize,
      profile.householdSize,
      profile.primaryFocus,
      profile.experienceLevel,
      profile.marketingOptIn,
    ],
  );
  return result.rows[0];
}

export function serializeProfile(profile: ProfileRecord) {
  return {
    fullName: profile.full_name,
    zipCode: profile.zip_code,
    propertyType: profile.property_type,
    lotSize: profile.lot_size,
    householdSize: profile.household_size,
    primaryFocus: profile.primary_focus,
    experienceLevel: profile.experience_level,
    marketingOptIn: profile.marketing_opt_in,
  };
}

export function profileSummary(profile: ProfileRecord): string {
  const size = profile.lot_size ? ` · ${profile.lot_size}` : "";
  return `${profile.zip_code} · ${profile.property_type}${size}`;
}

export function quickStartMessage(profile: ProfileRecord): string {
  const size = profile.lot_size ? `${profile.lot_size} ` : "";
  return `Your ${size}${profile.property_type} starter plan is ready`;
}

export function quickStartFocus(profile: ProfileRecord): string {
  if (profile.primary_focus.length === 0) {
    return "Homestead";
  }
  return profile.primary_focus.join(" · ");
}
