import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  fitCamera,
  safeRoundRectRadius,
  screenPanToCameraDelta,
  screenToWorld,
  worldToScreen,
} from "../lib/farm-sim-draw";
import {
  BUILD_TRAY_DEFAULT_OPEN,
  ROTATE_YARD_DEFAULT_OPEN,
  defaultPlantCropTab,
  farmSimRotationDegrees,
  farmSimRotationLabel,
  farmSimRotationTarget,
  plantPickerCrops,
} from "../lib/farm-sim-ui";
import { computeExclusionSummary } from "../lib/yard-math";
import type { YardElement } from "../lib/yard-model";

const bed: YardElement = {
  id: "bed-1",
  label: "Raised Bed 4×8",
  kind: "raised_bed",
  xFt: 8,
  yFt: 10,
  widthFt: 4,
  lengthFt: 8,
  rotationDeg: 45,
  crop: "tomato",
  crops: ["tomato"],
  layoutVersion: 2,
};

describe("farm sim mobile HUD defaults", () => {
  it("starts with the build tray and yard rotate slider collapsed", () => {
    assert.equal(BUILD_TRAY_DEFAULT_OPEN, false);
    assert.equal(ROTATE_YARD_DEFAULT_OPEN, false);
    assert.equal(defaultPlantCropTab(), "backyard");
    assert.equal(plantPickerCrops()[0]?.key, "tomato");
  });

  it("labels the single slider for whole-yard or selected-item rotation", () => {
    assert.equal(farmSimRotationTarget(null), "whole-yard");
    assert.equal(farmSimRotationTarget(bed), "selected-item");
    assert.equal(farmSimRotationLabel(null, 20), "ROTATE · WHOLE YARD · 20°");
    assert.equal(
      farmSimRotationLabel(bed, 20),
      "ROTATE · SELECTED ITEM · RAISED BED 4×8 · 45°",
    );
    assert.equal(farmSimRotationDegrees(null, 20), 20);
    assert.equal(farmSimRotationDegrees(bed, 20), 45);
  });
});

describe("farm sim canvas rotation", () => {
  const camera = { x: 50, y: 30, zoom: 1.2, rotationDeg: 90 };
  const width = 390;
  const height = 640;
  const pxPerFt = 7;

  it("round-trips world and screen points after whole-yard rotation", () => {
    const world = { x: 62, y: 18 };
    const screen = worldToScreen(world, camera, width, height, pxPerFt);
    const restored = screenToWorld(screen, camera, width, height, pxPerFt);
    assert.ok(Math.abs(restored.x - world.x) < 1e-6);
    assert.ok(Math.abs(restored.y - world.y) < 1e-6);
  });

  it("pans in screen space even when the property view is rotated", () => {
    const delta = screenPanToCameraDelta(10, 0, camera, pxPerFt);
    assert.ok(Math.abs(delta.x - 0) < 1e-6, `x ${delta.x}`);
    assert.ok(delta.y !== 0);
  });

  it("fits a rotated yard without changing usable square footage math", () => {
    const outer = [
      { x: 0, y: 0 },
      { x: 80, y: 0 },
      { x: 80, y: 40 },
      { x: 0, y: 40 },
    ];
    const fitted = fitCamera(outer, 390, 640, pxPerFt, 45);
    assert.equal(fitted.rotationDeg, 45);
    assert.ok(fitted.zoom > 0.25);
    const summary = computeExclusionSummary(
      [
        { lat: 34.2, lng: -77.8 },
        { lat: 34.21, lng: -77.8 },
        { lat: 34.21, lng: -77.81 },
        { lat: 34.2, lng: -77.81 },
      ],
      [],
    );
    assert.ok(summary.usableSqFt > 0);
  });

  it("never asks canvas arcTo for a negative corner radius", () => {
    assert.equal(safeRoundRectRadius(3.2, 2.1, 3), 1.05);
    assert.equal(safeRoundRectRadius(-0.375, 4, 2), 0);
    assert.equal(safeRoundRectRadius(4, -1, 2), 0);
    assert.ok(safeRoundRectRadius(2, 2, 3) >= 0);
  });
});
