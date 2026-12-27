import { NextResponse } from "next/server";
import { getSessionProfile } from "@/lib/auth";
import {
  deleteYardPlanByUserId,
  getYardPlanByUserId,
  serializeYardPlan,
  upsertYardPlan,
  validateYardPayload,
} from "@/lib/yard";

export const runtime = "nodejs";

async function requireCompletedProfile() {
  const session = await getSessionProfile();
  if (!session?.user) {
    return {
      error: NextResponse.json({ error: "Sign in required." }, { status: 401 }),
    };
  }
  if (!session.profile) {
    return {
      error: NextResponse.json(
        { error: "Complete your profile to use the yard planner." },
        { status: 403 },
      ),
    };
  }
  return { userId: session.user.id };
}

export async function GET() {
  const gate = await requireCompletedProfile();
  if ("error" in gate) {
    return gate.error;
  }

  const yard = await getYardPlanByUserId(gate.userId);
  return NextResponse.json({ yard: yard ? serializeYardPlan(yard) : null });
}

export async function PUT(request: Request) {
  const gate = await requireCompletedProfile();
  if ("error" in gate) {
    return gate.error;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = validateYardPayload(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const yard = await upsertYardPlan(gate.userId, parsed.data);
  return NextResponse.json({ yard: serializeYardPlan(yard) });
}

export async function DELETE() {
  const gate = await requireCompletedProfile();
  if ("error" in gate) {
    return gate.error;
  }

  await deleteYardPlanByUserId(gate.userId);
  return NextResponse.json({ yard: null });
}
