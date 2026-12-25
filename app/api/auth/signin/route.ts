import { NextResponse } from "next/server";
import { createSessionToken, sessionCookieOptions } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/constants";
import { verifyPassword } from "@/lib/password";
import { findUserByEmail, getProfileByUserId } from "@/lib/profile";
import { validateSigninPayload } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validateSigninPayload(body);
  if (!parsed.ok) {
    return NextResponse.json({ errors: parsed.errors }, { status: 400 });
  }

  const user = await findUserByEmail(parsed.data.email);
  const valid = user
    ? await verifyPassword(parsed.data.password, user.password_hash)
    : false;

  if (!user || !valid) {
    return NextResponse.json(
      { error: "Email or password is incorrect." },
      { status: 401 },
    );
  }

  const profile = await getProfileByUserId(user.id);
  const response = NextResponse.json({
    redirect: profile ? "/home" : "/onboarding",
  });
  response.cookies.set(
    SESSION_COOKIE,
    createSessionToken(user.id),
    sessionCookieOptions(),
  );
  return response;
}
