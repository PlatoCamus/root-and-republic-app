import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { createUser, findUserByEmail } from "@/lib/profile";
import { validateSignupPayload } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validateSignupPayload(body);
  if (!parsed.ok) {
    return NextResponse.json({ errors: parsed.errors }, { status: 400 });
  }

  const existing = await findUserByEmail(parsed.data.email);
  if (existing) {
    return NextResponse.json(
      { errors: { email: "An account with that email already exists." } },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await createUser(parsed.data.email, passwordHash);
  const response = NextResponse.json({ redirect: "/onboarding" });
  setSessionCookie(response, user.id, false);
  return response;
}
