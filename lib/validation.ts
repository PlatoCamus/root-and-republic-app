import {
  EXPERIENCE_LEVELS,
  FOCUS_TAGS,
  PROPERTY_TYPES,
  type ExperienceLevel,
  type FocusTag,
  type PropertyType,
} from "./constants";

export type ProfileInput = {
  fullName: string;
  zipCode: string;
  propertyType: PropertyType;
  lotSize: string | null;
  householdSize: number;
  primaryFocus: FocusTag[];
  experienceLevel: ExperienceLevel;
  marketingOptIn: boolean;
};

export type FieldErrors = Record<string, string>;

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: FieldErrors };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ZIP_PATTERN = /^\d{5}$/;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateSignupPayload(input: unknown): ValidationResult<{
  email: string;
  password: string;
}> {
  const body = asRecord(input);
  const errors: FieldErrors = {};
  const email = normalizeEmail(readString(body?.email));
  const password = typeof body?.password === "string" ? body.password : "";

  if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, data: { email, password } };
}

export function validateSigninPayload(input: unknown): ValidationResult<{
  email: string;
  password: string;
}> {
  const body = asRecord(input);
  const errors: FieldErrors = {};
  const email = normalizeEmail(readString(body?.email));
  const password = typeof body?.password === "string" ? body.password : "";

  if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!password) {
    errors.password = "Enter your password.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, data: { email, password } };
}

export function validateProfilePayload(
  input: unknown,
): ValidationResult<ProfileInput> {
  const body = asRecord(input);
  const errors: FieldErrors = {};

  const fullName = readString(body?.fullName);
  const zipCode = readString(body?.zipCode);
  const propertyType = readString(body?.propertyType);
  const lotSizeRaw = readString(body?.lotSize);
  const experienceLevel = readString(body?.experienceLevel);
  const householdRaw = body?.householdSize;
  const focusRaw = body?.primaryFocus;
  const marketingOptIn = Boolean(body?.marketingOptIn);

  if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = "Enter your full name.";
  }
  if (!ZIP_PATTERN.test(zipCode)) {
    errors.zipCode = "Enter a 5-digit US ZIP code.";
  }
  if (!PROPERTY_TYPES.includes(propertyType as PropertyType)) {
    errors.propertyType = "Choose a property type.";
  }

  const householdSize =
    typeof householdRaw === "number"
      ? householdRaw
      : typeof householdRaw === "string"
        ? Number(householdRaw)
        : NaN;
  if (!Number.isInteger(householdSize) || householdSize < 1 || householdSize > 30) {
    errors.householdSize = "Household size must be a whole number of at least 1.";
  }

  if (!EXPERIENCE_LEVELS.includes(experienceLevel as ExperienceLevel)) {
    errors.experienceLevel = "Choose an experience level.";
  }

  const primaryFocus: FocusTag[] = [];
  if (!Array.isArray(focusRaw) || focusRaw.length === 0) {
    errors.primaryFocus = "Choose at least one primary focus.";
  } else {
    for (const tag of focusRaw) {
      if (typeof tag !== "string" || !FOCUS_TAGS.includes(tag as FocusTag)) {
        errors.primaryFocus = "Primary focus includes an unknown tag.";
        break;
      }
      if (!primaryFocus.includes(tag as FocusTag)) {
        primaryFocus.push(tag as FocusTag);
      }
    }
  }

  if (lotSizeRaw.length > 40) {
    errors.lotSize = "Lot size must be 40 characters or fewer.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      fullName,
      zipCode,
      propertyType: propertyType as PropertyType,
      lotSize: lotSizeRaw.length > 0 ? lotSizeRaw : null,
      householdSize,
      primaryFocus,
      experienceLevel: experienceLevel as ExperienceLevel,
      marketingOptIn,
    },
  };
}
