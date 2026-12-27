import { NextResponse } from "next/server";
import { getYardPlanByUserId } from "@/lib/yard";
import {
  getClimateOverride,
  listPlannedCrops,
  resolveClimate,
  saveClimateOverride,
  validateClimatePayload,
} from "@/lib/planned-crops";
import { requireCompletedProfile } from "@/lib/require-profile";

export const runtime = "nodejs";

export async function GET() {
  const gate = await requireCompletedProfile(
    "Complete your profile to use the planting calendar.",
  );
  if ("error" in gate) {
    return gate.error;
  }

  const [yard, override, crops] = await Promise.all([
    getYardPlanByUserId(gate.userId),
    getClimateOverride(gate.userId),
    listPlannedCrops(gate.userId),
  ]);

  const climate = resolveClimate({
    lat: yard?.center_lat ?? null,
    lng: yard?.center_lng ?? null,
    zip: gate.profile.zip_code,
    state: gate.profile.state,
    city: gate.profile.city,
    override,
  });

  return NextResponse.json({
    climate,
    override,
    crops,
    yardCenter:
      yard?.center_lat != null && yard?.center_lng != null
        ? { lat: yard.center_lat, lng: yard.center_lng }
        : null,
  });
}

export async function PUT(request: Request) {
  const gate = await requireCompletedProfile(
    "Complete your profile to use the planting calendar.",
  );
  if ("error" in gate) {
    return gate.error;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = validateClimatePayload(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const override = await saveClimateOverride(gate.userId, parsed.data);
  const yard = await getYardPlanByUserId(gate.userId);
  const climate = resolveClimate({
    lat: yard?.center_lat ?? null,
    lng: yard?.center_lng ?? null,
    zip: gate.profile.zip_code,
    state: gate.profile.state,
    city: gate.profile.city,
    override,
  });
  return NextResponse.json({ climate, override });
}
