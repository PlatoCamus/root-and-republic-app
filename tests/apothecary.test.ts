import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  APOTHECARY_RECIPES,
  getRecipeBySlug,
  scaleFactor,
  scaleRecipeIngredients,
  scaleYield,
} from "../lib/apothecary";

describe("apothecary catalog", () => {
  it("includes the ten traditional household remedies", () => {
    assert.equal(APOTHECARY_RECIPES.length, 10);
    assert.deepEqual(
      APOTHECARY_RECIPES.map((recipe) => recipe.slug),
      [
        "fire-cider",
        "nettle-elderflower-tincture",
        "white-willow-ginger-tincture",
        "elderberry-spice-syrup",
        "calendula-plantain-salve",
        "peppermint-ginger-fennel-tincture",
        "chamomile-lemon-balm-tincture",
        "mullein-thyme-oxymel",
        "arnica-muscle-rub",
        "honey-acv-shrub",
      ],
    );
  });

  it("keeps FDA-style cure claims out of the recipe copy", () => {
    const blob = JSON.stringify(APOTHECARY_RECIPES).toLowerCase();
    assert.equal(blob.includes("antibiotic"), false);
    assert.equal(blob.includes("antihistamine"), false);
  });
});

describe("scaleRecipeIngredients", () => {
  const fireCider = getRecipeBySlug("fire-cider");
  assert.ok(fireCider);

  it("keeps the default family-of-4, 3-month batch unscaled", () => {
    assert.equal(scaleFactor(4, 3), 1);
    const scaled = scaleRecipeIngredients(fireCider, 4, 3);
    const vinegar = scaled.find((item) => item.name === "Raw apple cider vinegar");
    const jars = scaled.find((item) => item.container);
    assert.equal(vinegar?.scaledAmount, 8);
    assert.equal(vinegar?.displayAmount, "8 cups");
    assert.equal(jars?.scaledAmount, 2);
    assert.equal(scaleYield(fireCider, 4, 3), "2 quart mason jars");
  });

  it("scales a smaller household and shorter coverage down", () => {
    const scaled = scaleRecipeIngredients(fireCider, 2, 3);
    const vinegar = scaled.find((item) => item.name === "Raw apple cider vinegar");
    const honey = scaled.find((item) => item.name === "Raw honey");
    assert.equal(vinegar?.scaledAmount, 4);
    assert.equal(honey?.scaledAmount, 0.5);
    assert.equal(honey?.displayAmount, "1/2 cup");
  });

  it("scales a larger household and longer coverage up, including containers", () => {
    const scaled = scaleRecipeIngredients(fireCider, 8, 6);
    const vinegar = scaled.find((item) => item.name === "Raw apple cider vinegar");
    const jars = scaled.find((item) => item.container);
    assert.equal(scaleFactor(8, 6), 4);
    assert.equal(vinegar?.scaledAmount, 32);
    assert.equal(jars?.scaledAmount, 8);
    assert.equal(scaleYield(fireCider, 8, 6), "8 quart mason jars");
  });

  it("rounds dropper bottles up for a one-month single serving", () => {
    const tincture = getRecipeBySlug("nettle-elderflower-tincture");
    assert.ok(tincture);
    const scaled = scaleRecipeIngredients(tincture, 1, 1);
    const bottles = scaled.find((item) => item.container);
    assert.ok((bottles?.scaledAmount ?? 0) >= 1);
    assert.equal(Number.isInteger(bottles?.scaledAmount), true);
  });
});
