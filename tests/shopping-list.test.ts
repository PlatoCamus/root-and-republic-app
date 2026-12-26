import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getRecipeBySlug, scaleRecipeIngredients } from "../lib/apothecary";
import {
  aggregateShoppingList,
  combinedItemLabel,
  normalizeIngredientName,
  removeShoppingEntry,
  type ShoppingListEntryInput,
} from "../lib/shopping-list";

function entry(
  id: string,
  slug: string,
  items: ShoppingListEntryInput["items"],
): ShoppingListEntryInput {
  return {
    id,
    recipeSlug: slug,
    recipeTitle: slug,
    familySize: 4,
    months: 3,
    items,
  };
}

describe("shopping list aggregation", () => {
  it("normalizes fresh ginger names so two recipes merge", () => {
    assert.equal(
      normalizeIngredientName("Fresh ginger, grated"),
      "fresh ginger",
    );
    assert.equal(
      normalizeIngredientName("Fresh ginger, sliced"),
      "fresh ginger",
    );
    assert.notEqual(
      normalizeIngredientName("Dried ginger root"),
      normalizeIngredientName("Fresh ginger, grated"),
    );
  });

  it("adds pounds and upgrades ounces to pounds", () => {
    const pounds = aggregateShoppingList([
      entry("a", "one", [{ name: "Ginger", amount: 2, unit: "lb" }]),
      entry("b", "two", [{ name: "Ginger", amount: 1, unit: "lb" }]),
    ]);
    assert.equal(pounds[0]?.displayAmount, "3 lb");

    const ounces = aggregateShoppingList([
      entry("a", "one", [{ name: "Ginger", amount: 12, unit: "oz" }]),
      entry("b", "two", [{ name: "Ginger", amount: 8, unit: "oz" }]),
    ]);
    assert.equal(ounces[0]?.displayAmount, "1 lb 4 oz");
  });

  it("promotes compatible volume units", () => {
    const tbsp = aggregateShoppingList([
      entry("a", "one", [{ name: "Honey", amount: 4, unit: "tbsp" }]),
    ]);
    assert.equal(tbsp[0]?.displayAmount, "1/4 cup");

    const quarts = aggregateShoppingList([
      entry("a", "one", [{ name: "Vinegar", amount: 4, unit: "cups" }]),
    ]);
    assert.equal(quarts[0]?.displayAmount, "1 quart");

    const fluid = aggregateShoppingList([
      entry("a", "one", [{ name: "Water", amount: 16, unit: "fl oz" }]),
    ]);
    assert.equal(fluid[0]?.displayAmount, "2 cups");
  });

  it("sums identical containers and recalculates after removing a recipe", () => {
    const first = entry("jars-a", "fire-cider", [
      {
        name: "Quart mason jars with lids",
        amount: 2,
        unit: "quart mason jars",
        container: true,
      },
    ]);
    const second = entry("jars-b", "fire-cider", [
      {
        name: "Quart mason jars with lids",
        amount: 3,
        unit: "quart mason jars",
        container: true,
      },
    ]);
    const combined = aggregateShoppingList([first, second]);
    assert.equal(combined[0]?.displayAmount, "5 quart mason jars");

    const afterRemove = aggregateShoppingList(removeShoppingEntry([first, second], "jars-b"));
    assert.equal(afterRemove[0]?.displayAmount, "2 quart mason jars");
  });

  it("merges overlapping Fire Cider and Elderberry Syrup ingredients", () => {
    const fireCider = getRecipeBySlug("fire-cider");
    const elderberry = getRecipeBySlug("elderberry-spice-syrup");
    assert.ok(fireCider && elderberry);

    const combined = aggregateShoppingList([
      {
        id: "fc",
        recipeSlug: fireCider.slug,
        recipeTitle: fireCider.title,
        familySize: 4,
        months: 3,
        items: scaleRecipeIngredients(fireCider, 4, 3).map((item) => ({
          name: item.name,
          amount: item.scaledAmount,
          unit: item.unit,
          container: item.container,
        })),
      },
      {
        id: "eb",
        recipeSlug: elderberry.slug,
        recipeTitle: elderberry.title,
        familySize: 4,
        months: 3,
        items: scaleRecipeIngredients(elderberry, 4, 3).map((item) => ({
          name: item.name,
          amount: item.scaledAmount,
          unit: item.unit,
          container: item.container,
        })),
      },
    ]);

    const ginger = combined.find((item) =>
      item.key.startsWith("fresh ginger::"),
    );
    const honey = combined.find((item) => item.key.startsWith("raw honey::"));
    assert.ok(ginger, "fresh ginger should merge across the two recipes");
    assert.equal(ginger?.displayAmount, "1 cup 2 tbsp");
    assert.ok(honey);
    assert.equal(honey?.displayAmount, "2 cups");

    const cinnamon = combined.find((item) =>
      item.key.includes("cinnamon stick"),
    );
    const garlic = combined.find((item) => item.key.startsWith("garlic"));
    assert.ok(cinnamon && garlic);
    assert.equal(combinedItemLabel(cinnamon), "2 cinnamon sticks");
    assert.equal(combinedItemLabel(garlic), "20 cloves Garlic");
    const jars = combined.find((item) => item.container && item.key.includes("quart mason"));
    const elderJars = combined.find((item) => item.container && item.key.includes("8 oz jar"));
    assert.ok(jars && elderJars);
    assert.equal(combinedItemLabel(jars), "2 Quart mason jars with lids");
    assert.equal(combinedItemLabel(elderJars), "2 Pint mason jars or 8 oz jars");
  });
});
