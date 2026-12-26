import { query } from "./db";
import {
  aggregateShoppingList,
  type AggregatedShoppingItem,
  type ShoppingListItemInput,
} from "./shopping-list";

export type ShoppingEntryRecord = {
  id: string;
  user_id: string;
  recipe_slug: string;
  recipe_title: string;
  family_size: number;
  months: number;
  items_json: unknown;
  created_at: Date;
};

export type ShoppingEntryPayload = {
  id: string;
  recipeSlug: string;
  recipeTitle: string;
  familySize: number;
  months: number;
  items: ShoppingListItemInput[];
  createdAt: string;
};

export type ShoppingListPayload = {
  entries: ShoppingEntryPayload[];
  items: AggregatedShoppingItem[];
  checkedKeys: string[];
  recipeCount: number;
  itemCount: number;
};

function parseItems(value: unknown): ShoppingListItemInput[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: ShoppingListItemInput[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const record = item as Record<string, unknown>;
    if (typeof record.name !== "string" || typeof record.unit !== "string") {
      continue;
    }
    const amount = typeof record.amount === "number" ? record.amount : Number(record.amount);
    if (!Number.isFinite(amount)) {
      continue;
    }
    items.push({
      name: record.name,
      amount,
      unit: record.unit,
      shoppingName:
        typeof record.shoppingName === "string" ? record.shoppingName : undefined,
      container: record.container === true,
    });
  }
  return items;
}

function parseCheckedKeys(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

export function serializeShoppingEntry(
  record: ShoppingEntryRecord,
): ShoppingEntryPayload {
  return {
    id: record.id,
    recipeSlug: record.recipe_slug,
    recipeTitle: record.recipe_title,
    familySize: record.family_size,
    months: record.months,
    items: parseItems(record.items_json),
    createdAt: record.created_at.toISOString(),
  };
}

export async function listShoppingEntries(
  userId: string,
): Promise<ShoppingEntryRecord[]> {
  const result = await query<ShoppingEntryRecord>(
    `SELECT id, user_id, recipe_slug, recipe_title, family_size, months, items_json, created_at
     FROM apothecary_shopping_entries
     WHERE user_id = $1
     ORDER BY created_at ASC`,
    [userId],
  );
  return result.rows;
}

export async function getShoppingChecks(userId: string): Promise<string[]> {
  const result = await query<{ checked_keys: unknown }>(
    `SELECT checked_keys
     FROM apothecary_shopping_checks
     WHERE user_id = $1`,
    [userId],
  );
  return parseCheckedKeys(result.rows[0]?.checked_keys);
}

export async function getShoppingListPayload(
  userId: string,
): Promise<ShoppingListPayload> {
  const [records, checkedKeys] = await Promise.all([
    listShoppingEntries(userId),
    getShoppingChecks(userId),
  ]);
  const entries = records.map(serializeShoppingEntry);
  const items = aggregateShoppingList(entries);
  const validKeys = new Set(items.map((item) => item.key));
  return {
    entries,
    items,
    checkedKeys: checkedKeys.filter((key) => validKeys.has(key)),
    recipeCount: entries.length,
    itemCount: items.length,
  };
}

export async function addShoppingEntry(
  userId: string,
  input: {
    recipeSlug: string;
    recipeTitle: string;
    familySize: number;
    months: number;
    items: ShoppingListItemInput[];
  },
): Promise<ShoppingEntryRecord> {
  const result = await query<ShoppingEntryRecord>(
    `INSERT INTO apothecary_shopping_entries (
        user_id, recipe_slug, recipe_title, family_size, months, items_json
     ) VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     RETURNING id, user_id, recipe_slug, recipe_title, family_size, months, items_json, created_at`,
    [
      userId,
      input.recipeSlug,
      input.recipeTitle,
      input.familySize,
      input.months,
      JSON.stringify(input.items),
    ],
  );
  return result.rows[0];
}

export async function saveShoppingChecks(
  userId: string,
  checkedKeys: string[],
): Promise<string[]> {
  const unique = [...new Set(checkedKeys.filter((key) => key.trim()))];
  await query(
    `INSERT INTO apothecary_shopping_checks (user_id, checked_keys, updated_at)
     VALUES ($1, $2::jsonb, now())
     ON CONFLICT (user_id) DO UPDATE SET
       checked_keys = EXCLUDED.checked_keys,
       updated_at = now()`,
    [userId, JSON.stringify(unique)],
  );
  return unique;
}

export async function deleteShoppingEntry(
  userId: string,
  entryId: string,
): Promise<boolean> {
  const result = await query(
    `DELETE FROM apothecary_shopping_entries
     WHERE user_id = $1 AND id = $2`,
    [userId, entryId],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function clearShoppingList(userId: string): Promise<void> {
  await query(`DELETE FROM apothecary_shopping_entries WHERE user_id = $1`, [
    userId,
  ]);
  await query(
    `INSERT INTO apothecary_shopping_checks (user_id, checked_keys, updated_at)
     VALUES ($1, '[]'::jsonb, now())
     ON CONFLICT (user_id) DO UPDATE SET
       checked_keys = '[]'::jsonb,
       updated_at = now()`,
    [userId],
  );
}
