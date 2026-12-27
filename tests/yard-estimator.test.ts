import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  LOT_PRESETS,
  fallbackHouseRectangle,
  lotBoxAround,
  lotDimensionsFt,
} from "../lib/yard-estimator";
import { elementFitsYard, findOpenPlacement, pointInPolygon } from "../lib/yard-fit";
import { polygonAreaSqFeet, SQ_FT_PER_ACRE, type LatLng } from "../lib/yard-math";
import { projectPolygonsToLocalFeet } from "../lib/yard-math";

const ORIGIN: LatLng = { lat: 34.2104, lng: -77.8868 };

describe("pre-sized lot box geometry", () => {
  it("sizes 1/8 ac through 1 ac rectangles near the requested acreage", () => {
    for (const preset of LOT_PRESETS) {
      const box = lotBoxAround(ORIGIN, preset.acres);
      const area = polygonAreaSqFeet(box);
      const expected = preset.acres * SQ_FT_PER_ACRE;
      assert.equal(box.length, 4);
      assert.ok(
        Math.abs(area - expected) / expected < 0.03,
        `${preset.label} area ${area} should be near ${expected}`,
      );
      const dims = lotDimensionsFt(preset.acres);
      assert.ok(Math.abs(dims.widthFt * dims.depthFt - expected) < 1);
    }
  });

  it("builds a 40×30 ft fallback house around the tap", () => {
    const house = fallbackHouseRectangle(ORIGIN);
    const area = polygonAreaSqFeet(house);
    assert.equal(house.length, 4);
    assert.ok(Math.abs(area - 1200) < 40, `house area ${area}`);
  });
});

describe("placement fit validation", () => {
  const yard = lotBoxAround(ORIGIN, 0.25);
  const house = fallbackHouseRectangle(ORIGIN);
  const projected = projectPolygonsToLocalFeet(yard, [{ points: house }]);
  const outer = projected.outer;
  const exclusions = projected.exclusions.map((zone) => zone.localPoints);

  it("treats a point inside the yard polygon as inside", () => {
    const center = {
      x: outer.reduce((sum, point) => sum + point.x, 0) / outer.length,
      y: outer.reduce((sum, point) => sum + point.y, 0) / outer.length,
    };
    assert.equal(pointInPolygon(center, outer), true);
    assert.equal(pointInPolygon({ x: -20, y: -20 }, outer), false);
  });

  it("accepts a bed on open grass and rejects overlap with the house or yard edge", () => {
    const open = {
      xFt: 8,
      yFt: 8,
      widthFt: 4,
      lengthFt: 8,
      rotationDeg: 0,
    };
    assert.equal(elementFitsYard(open, outer, exclusions), true);

    const houseBox = projected.exclusions[0].localPoints;
    const hx =
      houseBox.reduce((sum, point) => sum + point.x, 0) / houseBox.length;
    const hy =
      houseBox.reduce((sum, point) => sum + point.y, 0) / houseBox.length;
    const overlapping = {
      xFt: hx - 2,
      yFt: hy - 2,
      widthFt: 4,
      lengthFt: 8,
      rotationDeg: 0,
    };
    assert.equal(elementFitsYard(overlapping, outer, exclusions), false);

    const outside = {
      xFt: -12,
      yFt: -12,
      widthFt: 4,
      lengthFt: 8,
      rotationDeg: 0,
    };
    assert.equal(elementFitsYard(outside, outer, exclusions), false);
  });

  it("finds an open grass spot when the view center sits on the house", () => {
    const houseBox = projected.exclusions[0].localPoints;
    const hx =
      houseBox.reduce((sum, point) => sum + point.x, 0) / houseBox.length;
    const hy =
      houseBox.reduce((sum, point) => sum + point.y, 0) / houseBox.length;
    const spot = findOpenPlacement(4, 8, outer, exclusions, { x: hx, y: hy });
    assert.ok(spot);
    assert.equal(
      elementFitsYard(
        { xFt: spot!.xFt, yFt: spot!.yFt, widthFt: 4, lengthFt: 8, rotationDeg: 0 },
        outer,
        exclusions,
      ),
      true,
    );
  });
});
