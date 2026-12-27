import { NextResponse } from "next/server";
import { getSessionProfile } from "./auth";

export async function requireCompletedProfile(forbiddenMessage: string) {
  const session = await getSessionProfile();
  if (!session?.user) {
    return {
      error: NextResponse.json({ error: "Sign in required." }, { status: 401 }),
    };
  }
  if (!session.profile) {
    return {
      error: NextResponse.json({ error: forbiddenMessage }, { status: 403 }),
    };
  }
  return { userId: session.user.id, profile: session.profile };
}
