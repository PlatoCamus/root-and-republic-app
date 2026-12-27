import { NextResponse } from "next/server";
import { requireCompletedProfile } from "@/lib/require-profile";
import {
  markTutorialSeen,
  serializeTutorialStatus,
} from "@/lib/tutorial-store";

export const runtime = "nodejs";

export async function POST() {
  const gate = await requireCompletedProfile(
    "Complete your profile to save tutorial progress.",
  );
  if ("error" in gate) {
    return gate.error;
  }

  const status = await markTutorialSeen(gate.userId);
  if (!status) {
    return NextResponse.json(
      { error: "Profile not found." },
      { status: 404 },
    );
  }

  return NextResponse.json(serializeTutorialStatus(status));
}
