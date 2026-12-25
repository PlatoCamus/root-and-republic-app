export type ProfileInput = {
  fullName: string;
  phoneNumber: string | null;
  streetAddress: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  emailMarketingOptIn: boolean;
  smsMarketingOptIn: boolean;
};

export type FieldErrors = Record<string, string>;

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: FieldErrors };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ZIP_PATTERN = /^\d{5}$/;
const STATE_PATTERN = /^[A-Z]{2}$/;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function readBoolean(value: unknown): boolean {
  return value === true || value === "true" || value === "on" || value === 1;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function isValidPhoneNumber(phone: string): boolean {
  const digits = phoneDigits(phone);
  if (digits.length === 10) {
    return true;
  }
  return digits.length === 11 && digits.startsWith("1");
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
  const phoneNumber = readString(body?.phoneNumber);
  const streetAddress = readString(body?.streetAddress);
  const city = readString(body?.city);
  const state = readString(body?.state).toUpperCase();
  const zipCode = readString(body?.zipCode);
  const emailMarketingOptIn = readBoolean(body?.emailMarketingOptIn);
  const smsMarketingOptIn = readBoolean(body?.smsMarketingOptIn);

  if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = "Enter your full name.";
  }

  if (phoneNumber.length > 0 && !isValidPhoneNumber(phoneNumber)) {
    errors.phoneNumber = "Enter a valid phone number.";
  } else if (smsMarketingOptIn && !isValidPhoneNumber(phoneNumber)) {
    errors.phoneNumber = "Enter a phone number to receive text updates.";
  }

  if (streetAddress.length > 120) {
    errors.streetAddress = "Street address must be 120 characters or fewer.";
  }
  if (city.length > 80) {
    errors.city = "City must be 80 characters or fewer.";
  }
  if (state.length > 0 && !STATE_PATTERN.test(state)) {
    errors.state = "Enter a 2-letter state code.";
  }
  if (zipCode.length > 0 && !ZIP_PATTERN.test(zipCode)) {
    errors.zipCode = "Enter a 5-digit US ZIP code.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      fullName,
      phoneNumber: phoneNumber.length > 0 ? phoneNumber : null,
      streetAddress: streetAddress.length > 0 ? streetAddress : null,
      city: city.length > 0 ? city : null,
      state: state.length > 0 ? state : null,
      zipCode: zipCode.length > 0 ? zipCode : null,
      emailMarketingOptIn,
      smsMarketingOptIn,
    },
  };
}
