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
  zip_code: string | null;
  phone_number: string | null;
  street_address: string | null;
  city: string | null;
  state: string | null;
  email_marketing_opt_in: boolean;
  sms_marketing_opt_in: boolean;
  sms_opt_in_at: Date | null;
  email_opt_in_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

const PROFILE_COLUMNS = `user_id, full_name, zip_code, phone_number, street_address,
            city, state, email_marketing_opt_in, sms_marketing_opt_in,
            sms_opt_in_at, email_opt_in_at, created_at, updated_at`;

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
    `SELECT ${PROFILE_COLUMNS}
     FROM user_profiles
     WHERE user_id = $1`,
    [userId],
  );
  return result.rows[0] ?? null;
}

function nextOptInAt(
  currentlyOptedIn: boolean,
  previouslyOptedIn: boolean,
  previousAt: Date | null,
): Date | null {
  if (!currentlyOptedIn) {
    return previousAt;
  }
  if (previouslyOptedIn && previousAt) {
    return previousAt;
  }
  return new Date();
}

export async function upsertProfile(
  userId: string,
  profile: ProfileInput,
): Promise<ProfileRecord> {
  const existing = await getProfileByUserId(userId);
  const emailOptInAt = nextOptInAt(
    profile.emailMarketingOptIn,
    Boolean(existing?.email_marketing_opt_in),
    existing?.email_opt_in_at ?? null,
  );
  const smsOptInAt = nextOptInAt(
    profile.smsMarketingOptIn,
    Boolean(existing?.sms_marketing_opt_in),
    existing?.sms_opt_in_at ?? null,
  );

  const result = await query<ProfileRecord>(
    `INSERT INTO user_profiles (
        user_id, full_name, zip_code, phone_number, street_address, city, state,
        email_marketing_opt_in, sms_marketing_opt_in, email_opt_in_at, sms_opt_in_at,
        marketing_opt_in
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $8)
     ON CONFLICT (user_id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        zip_code = EXCLUDED.zip_code,
        phone_number = EXCLUDED.phone_number,
        street_address = EXCLUDED.street_address,
        city = EXCLUDED.city,
        state = EXCLUDED.state,
        email_marketing_opt_in = EXCLUDED.email_marketing_opt_in,
        sms_marketing_opt_in = EXCLUDED.sms_marketing_opt_in,
        email_opt_in_at = EXCLUDED.email_opt_in_at,
        sms_opt_in_at = EXCLUDED.sms_opt_in_at,
        marketing_opt_in = EXCLUDED.email_marketing_opt_in,
        updated_at = now()
     RETURNING ${PROFILE_COLUMNS}`,
    [
      userId,
      profile.fullName,
      profile.zipCode,
      profile.phoneNumber,
      profile.streetAddress,
      profile.city,
      profile.state,
      profile.emailMarketingOptIn,
      profile.smsMarketingOptIn,
      emailOptInAt,
      smsOptInAt,
    ],
  );
  return result.rows[0];
}

export function serializeProfile(profile: ProfileRecord) {
  return {
    fullName: profile.full_name,
    phoneNumber: profile.phone_number,
    streetAddress: profile.street_address,
    city: profile.city,
    state: profile.state,
    zipCode: profile.zip_code,
    emailMarketingOptIn: profile.email_marketing_opt_in,
    smsMarketingOptIn: profile.sms_marketing_opt_in,
    emailOptInAt: profile.email_opt_in_at,
    smsOptInAt: profile.sms_opt_in_at,
  };
}

export function mailingAddressLine(profile: ProfileRecord): string {
  const street = profile.street_address?.trim() || "";
  const city = profile.city?.trim() || "";
  const state = profile.state?.trim() || "";
  const zip = profile.zip_code?.trim() || "";
  const cityState = [city, state].filter(Boolean).join(", ");
  return [street, cityState, zip].filter(Boolean).join(", ");
}

export function locationLabel(profile: ProfileRecord): string | null {
  const city = profile.city?.trim() || "";
  const state = profile.state?.trim() || "";
  if (city && state) {
    return `${city}, ${state}`;
  }
  if (city) {
    return city;
  }
  if (state) {
    return state;
  }
  return null;
}

export function profileSummary(profile: ProfileRecord): string {
  const name = profile.full_name.trim();
  const location = locationLabel(profile);
  if (name && location) {
    return `${name} · ${location}`;
  }
  if (name) {
    return name;
  }
  return "Member Profile Active";
}

export function quickStartMessage(profile: ProfileRecord): string {
  const name = profile.full_name.trim();
  if (!name) {
    return "Welcome";
  }
  const firstName = name.split(/\s+/)[0];
  return `Welcome, ${firstName}`;
}

export function quickStartDetail(profile: ProfileRecord): string {
  return locationLabel(profile) ?? "Member Profile Active";
}
