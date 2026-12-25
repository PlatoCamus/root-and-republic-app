import { NextResponse } from "next/server";
import { getSessionProfile } from "@/lib/auth";
import { geocodeQuery } from "@/lib/geocode";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getSessionProfile();
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  if (!session.profile) {
    return NextResponse.json(
      { error: "Complete your profile to use the yard planner." },
      { status: 403 },
    );
  }

  const query = new URL(request.url).searchParams.get("q") ?? "";
  const lookup = await geocodeQuery(query);
  if (!lookup.ok) {
    return NextResponse.json({ error: lookup.error }, { status: lookup.status });
  }

  return NextResponse.json(lookup.result);
}
