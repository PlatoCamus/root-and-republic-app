import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  APOTHECARY_CROP_KEYS,
  BACKYARD_CROP_KEYS,
  CROP_ICON_KEYS,
  DEFAULT_PLANT_CROP_TAB,
  cropLabelFontPx,
  cropMeta,
  cropsForPlantTab,
  elementCanvasLabel,
  formatPlantedCropLabel,
  growCardSlugForCrop,
  suggestedCropLabel,
} from "../lib/yard-crops";
import { parseYardElements } from "../lib/yard-model";

describe("crop icons and labels", () => {
  it("lists the ten workshop crop icons", () => {
    assert.deepEqual(CROP_ICON_KEYS.slice(0, 10), [
      "corn",
      "tomato",
      "potato",
      "garlic",
      "herbs",
      "peppers",
      "squash",
      "beans",
      "berries",
      "mixed_veg",
    ]);
    assert.ok(CROP_ICON_KEYS.includes("calendula"));
    assert.ok(CROP_ICON_KEYS.includes("turmeric"));
    assert.ok(CROP_ICON_KEYS.includes("cucumber"));
    assert.equal(cropMeta("tomato").shortLabel, "Tomatoes");
    assert.equal(suggestedCropLabel(10, 10, "corn"), "10×10 Corn");
    assert.equal(suggestedCropLabel(4, 8, "tomato"), "4×8 Tomatoes");
    assert.equal(suggestedCropLabel(4, 8, "none"), null);
  });

  it("keeps legacy elements without crop metadata compatible", () => {
    const parsed = parseYardElements([
      {
        id: "el-bed",
        label: "Raised Bed",
        kind: "raised_bed",
        xFt: 8,
        yFt: 10,
        widthFt: 4,
        lengthFt: 8,
        rotationDeg: 0,
      },
    ]);
    assert.ok(parsed);
    assert.equal(parsed?.[0].crop, "none");
    assert.deepEqual(parsed?.[0].crops, []);
    assert.equal(parsed?.[0].layoutVersion, 2);
    assert.equal(
      elementCanvasLabel(parsed?.[0].label ?? "", parsed?.[0].crop, 4, 8),
      "Raised Bed",
    );
  });

  it("accepts a named corn plot and rejects unknown crop keys", () => {
    const parsed = parseYardElements([
      {
        id: "el-corn",
        label: "10×10 Corn",
        kind: "garden_plot",
        xFt: 6,
        yFt: 6,
        widthFt: 10,
        lengthFt: 10,
        rotationDeg: 22,
        crop: "corn",
        layoutVersion: 2,
      },
    ]);
    assert.equal(parsed?.[0].crop, "corn");
    assert.equal(parsed?.[0].label, "10×10 Corn");

    const rejected = parseYardElements([
      {
        id: "el-bad",
        label: "Mystery",
        kind: "garden_plot",
        xFt: 1,
        yFt: 1,
        widthFt: 4,
        lengthFt: 4,
        rotationDeg: 0,
        crop: "wheat",
      },
    ]);
    assert.equal(rejected, null);
  });
});

describe("plant crop categories", () => {
  it("defaults the plant picker to common backyard crops", () => {
    assert.equal(DEFAULT_PLANT_CROP_TAB, "backyard");
    assert.deepEqual(
      cropsForPlantTab("backyard").map((crop) => crop.label),
      [
        "Tomatoes",
        "Sweet Corn",
        "Potatoes",
        "Bell Peppers",
        "Green Beans",
        "Zucchini / Squash",
        "Cucumbers",
        "Lettuce",
        "Carrots",
        "Strawberries",
        "Yellow Onion",
        "Garlic",
      ],
    );
    assert.deepEqual([...BACKYARD_CROP_KEYS], [
      "tomato",
      "corn",
      "potato",
      "peppers",
      "beans",
      "squash",
      "cucumber",
      "lettuce",
      "carrot",
      "berries",
      "yellow-onion",
      "garlic",
    ]);
  });

  it("keeps apothecary herbs on a second tab and calendar slugs optional", () => {
    assert.deepEqual(
      cropsForPlantTab("apothecary").map((crop) => crop.key),
      [...APOTHECARY_CROP_KEYS],
    );
    assert.equal(growCardSlugForCrop("tomato"), "tomatoes");
    assert.equal(growCardSlugForCrop("corn"), "sweet-corn");
    assert.equal(growCardSlugForCrop("potato"), "potatoes");
    assert.equal(growCardSlugForCrop("garlic"), "garlic");
    assert.equal(growCardSlugForCrop("calendula"), "calendula");
    assert.equal(growCardSlugForCrop("yellow-onion"), "yellow-onion");
  });

  it("loads newly added backyard crop keys on saved beds", () => {
    const parsed = parseYardElements([
      {
        id: "el-lettuce",
        label: "Lettuce Bed",
        kind: "raised_bed",
        xFt: 4,
        yFt: 4,
        widthFt: 4,
        lengthFt: 8,
        rotationDeg: 0,
        crop: "lettuce",
        crops: ["lettuce", "carrot"],
      },
    ]);
    assert.deepEqual(parsed?.[0].crops, ["lettuce", "carrot"]);
    assert.equal(parsed?.[0].crop, "lettuce");
  });
});

describe("readable planted crop labels", () => {
  it("renders crop names instead of microscopic markers", () => {
    assert.deepEqual(formatPlantedCropLabel(["tomato"]), {
      text: "Tomato",
      extraCount: 0,
      accents: ["#c4502a"],
    });
    assert.equal(formatPlantedCropLabel(["corn"])?.text, "Corn");
    assert.equal(formatPlantedCropLabel(["potato"])?.text, "Potato");
    assert.equal(formatPlantedCropLabel(["tomato", "corn"])?.text, "Tomato · Corn");
    assert.equal(formatPlantedCropLabel(["tomato", "corn", "potato"])?.extraCount, 1);
    assert.equal(formatPlantedCropLabel([]), null);
  });

  it("never shrinks canvas crop type below a readable screen size", () => {
    assert.ok(cropLabelFontPx(0.25) >= 13);
    assert.ok(cropLabelFontPx(1) >= 13);
    assert.ok(cropLabelFontPx(4.5) <= 18);
  });
});
