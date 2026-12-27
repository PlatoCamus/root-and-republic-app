import { NextResponse } from "next/server";
import { requireCompletedProfile } from "@/lib/require-profile";
import {
  getTutorialStatus,
  serializeTutorialStatus,
} from "@/lib/tutorial-store";

export const runtime = "nodejs";

export async function GET() {
  const gate = await requireCompletedProfile(
    "Complete your profile to view the app tutorial.",
  );
  if ("error" in gate) {
    return gate.error;
  }

  const status = await getTutorialStatus(gate.userId);
  return NextResponse.json(serializeTutorialStatus(status));
}
