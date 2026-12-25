import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from "./constants";
import { findUserById, getProfileByUserId, type ProfileRecord } from "./profile";
import {
  getSessionSecret,
  signSessionToken,
  verifySessionToken,
} from "./session";

export type SessionUser = {
  id: string;
  email: string;
};

export function createSessionToken(userId: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  return signSessionToken({ sub: userId, exp }, getSessionSecret());
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }

  const payload = verifySessionToken(token, getSessionSecret());
  if (!payload) {
    return null;
  }

  return findUserById(payload.sub);
}

export async function getSessionProfile(): Promise<{
  user: SessionUser;
  profile: ProfileRecord | null;
} | null> {
  const user = await getSessionUser();
  if (!user) {
    return null;
  }
  const profile = await getProfileByUserId(user.id);
  return { user, profile };
}
