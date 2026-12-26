import { NextResponse } from "next/server";
import {
  DURATION_OPTIONS,
  FAMILY_SIZE_MAX,
  FAMILY_SIZE_MIN,
  getRecipeBySlug,
  scaleRecipeIngredients,
} from "@/lib/apothecary";
import { getSessionProfile } from "@/lib/auth";
import {
  addShoppingEntry,
  clearShoppingList,
  deleteShoppingEntry,
  getShoppingListPayload,
  saveShoppingChecks,
} from "@/lib/shopping-store";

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
        { error: "Complete your profile to use the shopping list." },
        { status: 403 },
      ),
    };
  }
  return { userId: session.user.id };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

export async function GET() {
  const gate = await requireCompletedProfile();
  if ("error" in gate) {
    return gate.error;
  }
  const shoppingList = await getShoppingListPayload(gate.userId);
  return NextResponse.json({ shoppingList });
}

export async function POST(request: Request) {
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

  const record = asRecord(body);
  const recipeSlug =
    typeof record?.recipeSlug === "string" ? record.recipeSlug.trim() : "";
  const recipe = getRecipeBySlug(recipeSlug);
  if (!recipe) {
    return NextResponse.json({ error: "Unknown recipe." }, { status: 400 });
  }

  const familySizeRaw = Number(record?.familySize);
  const monthsRaw = Number(record?.months);
  const familySize = Number.isFinite(familySizeRaw)
    ? Math.min(FAMILY_SIZE_MAX, Math.max(FAMILY_SIZE_MIN, Math.round(familySizeRaw)))
    : 4;
  const months = DURATION_OPTIONS.includes(monthsRaw as (typeof DURATION_OPTIONS)[number])
    ? monthsRaw
    : 3;

  const items = scaleRecipeIngredients(recipe, familySize, months).map(
    (ingredient) => ({
      name: ingredient.name,
      amount: ingredient.scaledAmount,
      unit: ingredient.unit,
      shoppingName: ingredient.shoppingName,
      container: ingredient.container,
    }),
  );

  await addShoppingEntry(gate.userId, {
    recipeSlug: recipe.slug,
    recipeTitle: recipe.title,
    familySize,
    months,
    items,
  });

  const shoppingList = await getShoppingListPayload(gate.userId);
  return NextResponse.json({ shoppingList });
}

export async function PATCH(request: Request) {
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

  const record = asRecord(body);
  if (!Array.isArray(record?.checkedKeys)) {
    return NextResponse.json(
      { error: "checkedKeys must be an array of item keys." },
      { status: 400 },
    );
  }
  const checkedKeys = record.checkedKeys.filter(
    (item): item is string => typeof item === "string",
  );
  await saveShoppingChecks(gate.userId, checkedKeys);
  const shoppingList = await getShoppingListPayload(gate.userId);
  return NextResponse.json({ shoppingList });
}

export async function DELETE(request: Request) {
  const gate = await requireCompletedProfile();
  if ("error" in gate) {
    return gate.error;
  }

  const url = new URL(request.url);
  const entryId = url.searchParams.get("entryId");
  if (entryId) {
    const removed = await deleteShoppingEntry(gate.userId, entryId);
    if (!removed) {
      return NextResponse.json({ error: "Recipe entry not found." }, { status: 404 });
    }
  } else {
    await clearShoppingList(gate.userId);
  }

  const shoppingList = await getShoppingListPayload(gate.userId);
  return NextResponse.json({ shoppingList });
}
