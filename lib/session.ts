import { createHmac, timingSafeEqual } from "node:crypto";
import {
  INCOMPLETE_SESSION_TTL_SECONDS,
  SESSION_TTL_SECONDS,
} from "./constants";

export type SessionPayload = {
  sub: string;
  exp: number;
  profileComplete?: boolean;
};

export type SessionCookieOptions = {
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: "/";
  maxAge?: number;
};

function encode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function decode(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

export function signSessionToken(
  payload: SessionPayload,
  secret: string,
): string {
  const body = encode(JSON.stringify(payload));
  const signature = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
  nowMs: number = Date.now(),
): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  const [body, signature] = parts;
  if (!body || !signature) {
    return null;
  }

  const expected = createHmac("sha256", secret).update(body).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }

  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  try {
    const payload = JSON.parse(decode(body)) as SessionPayload;
    if (!payload || typeof payload.sub !== "string" || payload.sub.length === 0) {
      return null;
    }
    if (typeof payload.exp !== "number" || payload.exp * 1000 <= nowMs) {
      return null;
    }
    if (
      payload.profileComplete !== undefined &&
      typeof payload.profileComplete !== "boolean"
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length > 0) {
    return secret;
  }
  if (process.env.NODE_ENV !== "production") {
    return "dev-session-secret-root-and-republic";
  }
  throw new Error("SESSION_SECRET is required in production.");
}

export function sessionTtlSeconds(profileComplete: boolean): number {
  return profileComplete
    ? SESSION_TTL_SECONDS
    : INCOMPLETE_SESSION_TTL_SECONDS;
}

export function createSessionToken(
  userId: string,
  profileComplete: boolean,
): string {
  const exp = Math.floor(Date.now() / 1000) + sessionTtlSeconds(profileComplete);
  return signSessionToken(
    { sub: userId, exp, profileComplete },
    getSessionSecret(),
  );
}

export function sessionCookieOptions(
  profileComplete: boolean,
): SessionCookieOptions {
  const options: SessionCookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
  if (profileComplete) {
    options.maxAge = SESSION_TTL_SECONDS;
  }
  return options;
}
