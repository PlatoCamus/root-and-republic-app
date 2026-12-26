import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { plannedSpaceSqFt, type YardElement } from "../lib/yard-model";
import {
  elementAreaSqFt,
  inverseRotateDelta,
  inverseRotatePoint,
  legacyAabbOriginToUnrotated,
  normalizeDegrees,
  polygonAreaSqFt,
  rotatePoint,
  rotatedCorners,
  screenDragToLocalFeet,
} from "../lib/yard-rotation";

describe("free-angle rotation math", () => {
  it("normalizes canvas and block angles into 0..360", () => {
    assert.equal(normalizeDegrees(0), 0);
    assert.equal(normalizeDegrees(360), 0);
    assert.equal(normalizeDegrees(-90), 270);
    assert.equal(normalizeDegrees(450), 90);
  });

  it("keeps footprint area invariant to canvas and block rotation", () => {
    const widthFt = 10;
    const lengthFt = 10;
    const area = elementAreaSqFt(widthFt, lengthFt);
    for (const angle of [0, 17, 45, 90, 133, 180, 270, 359]) {
      const corners = rotatedCorners(4, 6, widthFt, lengthFt, angle);
      assert.ok(
        Math.abs(polygonAreaSqFt(corners) - area) < 1e-6,
        `angle ${angle} changed area`,
      );
    }

    const elements: YardElement[] = [
      {
        id: "corn",
        label: "10×10 Corn",
        kind: "garden_plot",
        xFt: 4,
        yFt: 6,
        widthFt: 10,
        lengthFt: 10,
        rotationDeg: 37,
        crop: "corn",
        layoutVersion: 2,
      },
      {
        id: "bed",
        label: "4×8 Tomatoes",
        kind: "raised_bed",
        xFt: 20,
        yFt: 8,
        widthFt: 4,
        lengthFt: 8,
        rotationDeg: 90,
        crop: "tomato",
        layoutVersion: 2,
      },
    ];
    assert.equal(plannedSpaceSqFt(elements), 132);
  });

  it("inverse-rotates screen drag deltas back into local yard feet", () => {
    const canvasRotationDeg = 90;
    const feetPerPixel = 0.5;
    const local = screenDragToLocalFeet(10, 0, canvasRotationDeg, feetPerPixel);
    // 90° canvas rotation: a screen drag to the right is a local southward move
    // after inverse rotation, then SVG y is flipped into north-up feet.
    assert.ok(Math.abs(local.x - 0) < 1e-6, `x ${local.x}`);
    assert.ok(Math.abs(local.y - 5) < 1e-6, `y ${local.y}`);

    const unrotated = inverseRotateDelta(8, 0, 0);
    assert.equal(unrotated.x, 8);
    assert.equal(unrotated.y, 0);

    const origin = { x: 50, y: 50 };
    const point = { x: 60, y: 50 };
    const rotated = rotatePoint(point, origin, 90);
    const restored = inverseRotatePoint(rotated, origin, 90);
    assert.ok(Math.abs(restored.x - point.x) < 1e-6);
    assert.ok(Math.abs(restored.y - point.y) < 1e-6);
  });

  it("converts a legacy 90° AABB origin into the unrotated origin", () => {
    const converted = legacyAabbOriginToUnrotated(10, 12, 4, 8);
    assert.equal(converted.xFt, 12);
    assert.equal(converted.yFt, 10);
  });
});
