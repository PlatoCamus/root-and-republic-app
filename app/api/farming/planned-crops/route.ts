import { NextResponse } from "next/server";
import {
  addPlannedCrop,
  isGrowCardSlug,
  listPlannedCrops,
  removePlannedCrop,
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
  const crops = await listPlannedCrops(gate.userId);
  return NextResponse.json({ crops });
}

export async function POST(request: Request) {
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
  const cropSlug =
    body && typeof body === "object" && "cropSlug" in body
      ? String((body as { cropSlug?: unknown }).cropSlug ?? "").trim()
      : "";
  if (!isGrowCardSlug(cropSlug)) {
    return NextResponse.json({ error: "Unknown grow card." }, { status: 400 });
  }
  const crops = await addPlannedCrop(gate.userId, cropSlug);
  return NextResponse.json({ crops });
}

export async function DELETE(request: Request) {
  const gate = await requireCompletedProfile(
    "Complete your profile to use the planting calendar.",
  );
  if ("error" in gate) {
    return gate.error;
  }
  const cropSlug = new URL(request.url).searchParams.get("cropSlug")?.trim() ?? "";
  if (!isGrowCardSlug(cropSlug)) {
    return NextResponse.json({ error: "Unknown grow card." }, { status: 400 });
  }
  const crops = await removePlannedCrop(gate.userId, cropSlug);
  return NextResponse.json({ crops });
}
