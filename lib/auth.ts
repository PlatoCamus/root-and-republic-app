import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { SESSION_COOKIE } from "./constants";
import { findUserById, getProfileByUserId, type ProfileRecord } from "./profile";
import {
  createSessionToken,
  getSessionSecret,
  sessionCookieOptions,
  verifySessionToken,
} from "./session";

export type SessionUser = {
  id: string;
  email: string;
};

export { createSessionToken, sessionCookieOptions };

export function setSessionCookie(
  response: NextResponse,
  userId: string,
  profileComplete: boolean,
) {
  response.cookies.set(
    SESSION_COOKIE,
    createSessionToken(userId, profileComplete),
    sessionCookieOptions(profileComplete),
  );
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
