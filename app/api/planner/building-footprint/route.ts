import { NextResponse } from "next/server";
import { getSessionProfile } from "@/lib/auth";
import {
  lookupBuildingFootprint,
  parseLatLngParam,
} from "@/lib/building-footprint";
import { isValidLatLng } from "@/lib/yard-math";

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

  const params = new URL(request.url).searchParams;
  const lat = parseLatLngParam(params.get("lat"));
  const lng = parseLatLngParam(params.get("lng"));
  if (lat == null || lng == null || !isValidLatLng({ lat, lng })) {
    return NextResponse.json(
      { error: "Provide a valid latitude and longitude." },
      { status: 400 },
    );
  }

  const footprint = await lookupBuildingFootprint(lat, lng);
  return NextResponse.json(footprint);
}
