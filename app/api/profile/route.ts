import { NextResponse } from "next/server";
import { getSessionUser, setSessionCookie } from "@/lib/auth";
import {
  getProfileByUserId,
  serializeProfile,
  upsertProfile,
} from "@/lib/profile";
import { validateProfilePayload } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const profile = await getProfileByUserId(user.id);
  if (!profile) {
    return NextResponse.json({ profile: null });
  }

  return NextResponse.json({ profile: serializeProfile(profile) });
}

export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validateProfilePayload(body);
  if (!parsed.ok) {
    return NextResponse.json({ errors: parsed.errors }, { status: 400 });
  }

  const profile = await upsertProfile(user.id, parsed.data);
  const response = NextResponse.json({
    profile: serializeProfile(profile),
    redirect: "/home",
  });
  setSessionCookie(response, user.id, true);
  return response;
}

export async function POST(request: Request) {
  return PUT(request);
}
