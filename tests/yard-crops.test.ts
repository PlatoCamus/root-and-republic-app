import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CROP_ICON_KEYS,
  cropMeta,
  elementCanvasLabel,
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
