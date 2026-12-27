import { NextResponse } from "next/server";
import {
  addFieldNote,
  deleteFieldNote,
  listFieldNotes,
  validateFieldNoteInput,
} from "@/lib/field-notes";
import { getForagingCard } from "@/lib/foraging";
import { requireCompletedProfile } from "@/lib/require-profile";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const gate = await requireCompletedProfile(
    "Complete your profile to save field notes.",
  );
  if ("error" in gate) {
    return gate.error;
  }
  const plantSlug = new URL(request.url).searchParams.get("plantSlug")?.trim() ?? "";
  if (!getForagingCard(plantSlug)) {
    return NextResponse.json({ error: "Unknown foraging plant." }, { status: 400 });
  }
  const notes = await listFieldNotes(gate.userId, plantSlug);
  return NextResponse.json({ notes });
}

export async function POST(request: Request) {
  const gate = await requireCompletedProfile(
    "Complete your profile to save field notes.",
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

  const parsed = validateFieldNoteInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const note = await addFieldNote(gate.userId, parsed.data);
  const notes = await listFieldNotes(gate.userId, parsed.data.plantSlug);
  return NextResponse.json({ note, notes });
}

export async function DELETE(request: Request) {
  const gate = await requireCompletedProfile(
    "Complete your profile to save field notes.",
  );
  if ("error" in gate) {
    return gate.error;
  }
  const url = new URL(request.url);
  const noteId = url.searchParams.get("id")?.trim() ?? "";
  const plantSlug = url.searchParams.get("plantSlug")?.trim() ?? "";
  if (!noteId) {
    return NextResponse.json({ error: "Note id is required." }, { status: 400 });
  }
  const removed = await deleteFieldNote(gate.userId, noteId);
  if (!removed) {
    return NextResponse.json({ error: "Field note not found." }, { status: 404 });
  }
  const notes = getForagingCard(plantSlug)
    ? await listFieldNotes(gate.userId, plantSlug)
    : [];
  return NextResponse.json({ notes });
}
