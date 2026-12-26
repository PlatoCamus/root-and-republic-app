import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeExclusionSummary,
  distanceFeet,
  formatArea,
  measureYard,
  offsetFeet,
  polygonAreaSqFeet,
  projectPolygonsToLocalFeet,
  sqFeetToAcres,
  type LatLng,
} from "../lib/yard-math";

const ORIGIN: LatLng = { lat: 34.2104, lng: -77.8868 };

function square(sideFeet: number): LatLng[] {
  return [
    offsetFeet(ORIGIN, 0, 0),
    offsetFeet(ORIGIN, 0, sideFeet),
    offsetFeet(ORIGIN, sideFeet, sideFeet),
    offsetFeet(ORIGIN, sideFeet, 0),
  ];
}

describe("yard math", () => {
  it("measures a 100 ft edge within a small geodesic tolerance", () => {
    const start = ORIGIN;
    const end = offsetFeet(ORIGIN, 0, 100);
    const length = distanceFeet(start, end);
    assert.ok(Math.abs(length - 100) < 0.6, `expected ~100 ft, got ${length}`);
  });

  it("computes edge lengths, perimeter, and area for a 100 ft square", () => {
    const points = square(100);
    const measured = measureYard(points);

    assert.equal(measured.edgesFeet.length, 4);
    for (const edge of measured.edgesFeet) {
      assert.ok(Math.abs(edge - 100) < 0.8, `edge ${edge} should be near 100 ft`);
    }
    assert.ok(
      Math.abs(measured.perimeterFt - 400) < 3,
      `perimeter ${measured.perimeterFt} should be near 400 ft`,
    );
    assert.ok(
      Math.abs(measured.areaSqFt - 10_000) < 80,
      `area ${measured.areaSqFt} should be near 10,000 sq ft`,
    );
    assert.ok(Math.abs(measured.areaAcres - 10_000 / 43_560) < 0.003);
  });

  it("converts 4,356 sq ft to 0.10 acres and formats the live label", () => {
    assert.equal(sqFeetToAcres(4356).toFixed(2), "0.10");
    assert.equal(formatArea(4356), "4,356 sq ft · 0.10 acres");
  });

  it("returns zero area until a polygon has three corners", () => {
    assert.equal(polygonAreaSqFeet([ORIGIN, offsetFeet(ORIGIN, 0, 50)]), 0);
    assert.equal(measureYard([ORIGIN]).perimeterFt, 0);
  });
});

describe("exclusion summary", () => {
  it("subtracts valid exclusion polygons and reports acres", () => {
    const outer = square(100);
    const house = [
      offsetFeet(ORIGIN, 20, 20),
      offsetFeet(ORIGIN, 20, 50),
      offsetFeet(ORIGIN, 50, 50),
      offsetFeet(ORIGIN, 50, 20),
    ];
    const summary = computeExclusionSummary(outer, [
      { points: house },
      { points: [ORIGIN, offsetFeet(ORIGIN, 0, 10)] },
    ]);

    assert.ok(Math.abs(summary.totalLotSqFt - 10_000) < 80);
    assert.ok(Math.abs(summary.excludedSqFt - 900) < 40);
    assert.ok(Math.abs(summary.usableSqFt - 9_100) < 100);
    assert.ok(Math.abs(summary.usableAcres - summary.usableSqFt / 43_560) < 1e-9);
  });

  it("clamps usable area at zero when exclusions exceed the lot", () => {
    const summary = computeExclusionSummary(square(20), [{ points: square(100) }]);
    assert.equal(summary.usableSqFt, 0);
    assert.ok(summary.excludedSqFt > summary.totalLotSqFt);
  });
});

describe("local feet projection", () => {
  it("projects a 100 ft square onto positive east/north feet from the southwest origin", () => {
    const outer = square(100);
    const projected = projectPolygonsToLocalFeet(outer, []);

    assert.ok(Math.abs(projected.widthFt - 100) < 1.5, `width ${projected.widthFt}`);
    assert.ok(Math.abs(projected.heightFt - 100) < 1.5, `height ${projected.heightFt}`);
    for (const point of projected.outer) {
      assert.ok(point.x >= -0.05, `x ${point.x} should be non-negative`);
      assert.ok(point.y >= -0.05, `y ${point.y} should be non-negative`);
    }

    const xs = projected.outer.map((point) => point.x);
    const ys = projected.outer.map((point) => point.y);
    assert.ok(Math.min(...xs) < 1);
    assert.ok(Math.min(...ys) < 1);
    assert.ok(Math.abs(Math.max(...xs) - 100) < 1.5);
    assert.ok(Math.abs(Math.max(...ys) - 100) < 1.5);
  });

  it("keeps exclusion polygons in the same local feet plane as the outer yard", () => {
    const house = [
      offsetFeet(ORIGIN, 10, 10),
      offsetFeet(ORIGIN, 10, 30),
      offsetFeet(ORIGIN, 30, 30),
      offsetFeet(ORIGIN, 30, 10),
    ];
    const projected = projectPolygonsToLocalFeet(square(80), [
      { id: "house-1", points: house },
    ]);
    const zone = projected.exclusions[0];
    assert.equal(zone.id, "house-1");
    const width =
      Math.max(...zone.localPoints.map((point) => point.x)) -
      Math.min(...zone.localPoints.map((point) => point.x));
    const height =
      Math.max(...zone.localPoints.map((point) => point.y)) -
      Math.min(...zone.localPoints.map((point) => point.y));
    assert.ok(Math.abs(width - 20) < 1, `exclusion width ${width}`);
    assert.ok(Math.abs(height - 20) < 1, `exclusion height ${height}`);
  });
});
